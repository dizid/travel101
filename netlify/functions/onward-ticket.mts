import type { Context } from '@netlify/functions'
import Stripe from 'stripe'
import { requireAuth, validateAuth } from './lib/auth.mts'
import { getDb } from './lib/db.mts'
import { checkRateLimit, getClientIp } from './lib/rate-limit.mts'
import { jsonResponse, errorResponse, badRequest, serverError, methodNotAllowed } from './lib/responses.mts'

// Service fee for non-Pro onward ticket reservation ($12.00)
const SERVICE_FEE_CENTS = 1200

// Pro users get 2 free bookings per month
const PRO_MONTHLY_LIMIT = 2

// Duffel REST API base URL
const DUFFEL_API_URL = 'https://api.duffel.com'

// Stripe uses static import (proven to bundle correctly in Netlify)
function getStripe() {
  const secretKey = Netlify.env.get('STRIPE_SECRET_KEY')
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY not configured')
  }
  return new Stripe(secretKey, { apiVersion: '2024-12-18.acacia' })
}

// Duffel uses direct fetch (SDK doesn't bundle in Netlify)
function getDuffelToken(): string {
  const token = Netlify.env.get('DUFFEL_API_TOKEN')
  if (!token) {
    throw new Error('DUFFEL_API_TOKEN not configured')
  }
  return token
}

async function duffelFetch(path: string, options: { method?: string; body?: unknown } = {}) {
  const token = getDuffelToken()
  const res = await fetch(`${DUFFEL_API_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Duffel-Version': 'v2',
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    ...(options.body ? { body: JSON.stringify({ data: options.body }) } : {}),
  })

  if (!res.ok) {
    const errorBody = await res.text()
    console.error(`Duffel API error (${res.status}):`, errorBody)
    throw new Error(`Duffel API returned ${res.status}: ${errorBody}`)
  }

  return res.json()
}

// Simplified offer shape returned to the client
interface SimplifiedOffer {
  id: string
  airline: string
  airlineCode: string | null
  price: string
  currency: string
  departureTime: string
  arrivalTime: string
  duration: string | null
  stops: number
  segments: {
    origin: string
    destination: string
    departureTime: string
    arrivalTime: string
    airline: string
    flightNumber: string
    duration: string | null
  }[]
}

interface SearchBody {
  action: 'search'
  origin: string
  destination: string
  date: string
}

interface StatusBody {
  action: 'status'
}

interface CreatePaymentBody {
  action: 'create-payment'
}

interface BookBody {
  action: 'book'
  offerId: string
  passenger: {
    given_name: string
    family_name: string
    born_on: string
    gender: 'm' | 'f'
    email: string
    phone: string
  }
  paymentIntentId?: string // Required for non-Pro, optional for Pro
}

type RequestBody = SearchBody | StatusBody | CreatePaymentBody | BookBody

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') return methodNotAllowed()

  let body: RequestBody
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  if (!body || !('action' in body)) {
    return badRequest('Missing action field')
  }

  try {
    switch (body.action) {
      // Public actions — no auth required
      case 'search':
        // T-0597: with a test token Duffel returns sandbox flights ("Duffel Airways"),
        // which travellers took for real offers; nothing is searched until booking is live.
        if (!duffelIsLive()) return bookingUnavailable()
        // Public and every new route costs a Duffel search (T-1199; per instance, see lib/rate-limit.mts)
        if (!checkRateLimit(`${getClientIp(req, context)}:onward-search`, 10, 60_000).allowed) {
          return errorResponse('Too many searches, please wait a minute', 429, 'RATE_LIMITED')
        }
        return await handleSearch(body)

      // Optional auth — returns defaults for unauthenticated users
      case 'status': {
        const auth = await validateAuth(req)
        return await handleStatus(auth.userId)
      }

      // Auth required
      case 'create-payment': {
        const userId = await requireAuthSafe(req)
        if (userId instanceof Response) return userId
        if (!duffelIsLive()) return bookingUnavailable()
        return await handleCreatePayment(userId)
      }
      case 'book': {
        const userId = await requireAuthSafe(req)
        if (userId instanceof Response) return userId
        if (!duffelIsLive()) return bookingUnavailable()
        return await handleBook(body, userId)
      }
      default:
        return badRequest('Invalid action. Must be: search, status, create-payment, or book')
    }
  } catch (error) {
    console.error(`Onward ticket error (action: ${body.action}):`, error)
    return serverError('Failed to process onward ticket request')
  }
}

/**
 * True only with a live Duffel token. With a test token (duffel_test_...) Duffel makes
 * sandbox orders that are not real reservations, so no one may pay $12 for one (T-0561;
 * the site's token was a test token on Nov 12 2026 and no booking had been made).
 */
function duffelIsLive(): boolean {
  return (Netlify.env.get('DUFFEL_API_TOKEN') || '').startsWith('duffel_live_')
}

function bookingUnavailable(): Response {
  return errorResponse(
    'Onward ticket booking is not available right now. No payment was taken.',
    503,
    'BOOKING_UNAVAILABLE'
  )
}

// Helper to require auth without throwing
async function requireAuthSafe(req: Request): Promise<string | Response> {
  try {
    return await requireAuth(req)
  } catch (authError) {
    if (authError instanceof Response) return authError
    return errorResponse('Unauthorized', 401)
  }
}

/**
 * Return Pro status and booking count for the current month.
 */
async function handleStatus(userId: string | null): Promise<Response> {
  // Unauthenticated users get default non-Pro status
  if (!userId) {
    return jsonResponse({
      isPro: false,
      bookingsThisMonth: 0,
      monthlyLimit: PRO_MONTHLY_LIMIT,
      serviceFee: SERVICE_FEE_CENTS,
      bookingLive: duffelIsLive(),
    })
  }

  const db = getDb()

  // Check Pro status from DB
  const userResult = await db`
    SELECT is_pro FROM user_profiles WHERE user_id = ${userId}
  `
  const isPro = userResult.length > 0 && userResult[0].is_pro === true

  let bookingsThisMonth = 0
  if (isPro) {
    const countResult = await db`
      SELECT COUNT(*)::int as count FROM onward_bookings
      WHERE user_id = ${userId}
        AND booking_type = 'pro'
        AND created_at >= date_trunc('month', NOW())
    `
    bookingsThisMonth = countResult[0]?.count || 0
  }

  return jsonResponse({
    isPro,
    bookingsThisMonth,
    monthlyLimit: PRO_MONTHLY_LIMIT,
    serviceFee: SERVICE_FEE_CENTS,
    // The page shows a 'paused' notice instead of the search while this is false (T-0597).
    bookingLive: duffelIsLive(),
  })
}

/**
 * Search for holdable (pay-later) flight offers via Duffel REST API.
 * Results are cached in ai_cache for 15 minutes.
 */
async function handleSearch(body: SearchBody): Promise<Response> {
  const { origin, destination, date } = body

  if (!origin || !destination || !date) {
    return badRequest('Missing required fields: origin, destination, date')
  }

  // Validate airport codes (3 uppercase letters)
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination)) {
    return badRequest('Invalid airport code. Must be 3 uppercase letters (e.g., BKK)')
  }

  // Validate date format (YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return badRequest('Invalid date format. Use YYYY-MM-DD')
  }

  // Check cache first (15-min TTL)
  const db = getDb()
  const cacheKey = `onward_${origin}_${destination}_${date}`

  const cached = await db`
    SELECT data FROM ai_cache
    WHERE cache_key = ${cacheKey}
    AND created_at > NOW() - INTERVAL '15 minutes'
    LIMIT 1
  `

  if (cached.length > 0) {
    return jsonResponse(cached[0].data)
  }

  // Search via Duffel REST API
  // Step 1: Create offer request
  const offerRequestRes = await duffelFetch('/air/offer_requests', {
    method: 'POST',
    body: {
      slices: [{
        origin,
        destination,
        departure_date: date,
      }],
      passengers: [{ type: 'adult' }],
      return_offers: false,
    },
  })

  const offerRequestId = offerRequestRes.data.id

  // Step 2: List offers sorted by price
  const offersRes = await duffelFetch(
    `/air/offers?offer_request_id=${offerRequestId}&sort=total_amount&limit=20`
  )

  // Filter to only holdable offers (no instant payment required)
  const holdableOffers = (offersRes.data || []).filter(
    (offer: any) => offer.payment_requirements?.requires_instant_payment === false
  )

  // Simplify offer data for the client
  const offers: SimplifiedOffer[] = holdableOffers.map((offer: any) => {
    const firstSlice = offer.slices?.[0]
    const segments = firstSlice?.segments || []
    const firstSegment = segments[0]
    const lastSegment = segments[segments.length - 1]

    return {
      id: offer.id,
      airline: offer.owner?.name || 'Unknown',
      airlineCode: offer.owner?.iata_code || null,
      price: offer.total_amount,
      currency: offer.total_currency,
      departureTime: firstSegment?.departing_at || '',
      arrivalTime: lastSegment?.arriving_at || '',
      duration: firstSlice?.duration || null,
      stops: segments.length - 1,
      segments: segments.map((seg: any) => ({
        origin: seg.origin?.iata_code || seg.origin?.iata_city_code || '',
        destination: seg.destination?.iata_code || seg.destination?.iata_city_code || '',
        departureTime: seg.departing_at,
        arrivalTime: seg.arriving_at,
        airline: seg.operating_carrier?.name || '',
        flightNumber: seg.marketing_carrier_flight_number || '',
        duration: seg.duration,
      })),
    }
  })

  const result = { offers }

  // Cache the results
  try {
    await db`
      INSERT INTO ai_cache (cache_key, data)
      VALUES (${cacheKey}, ${JSON.stringify(result)})
      ON CONFLICT (cache_key) DO UPDATE SET
        data = EXCLUDED.data,
        created_at = NOW()
    `
  } catch (cacheError) {
    console.error('Failed to cache onward ticket search:', cacheError)
  }

  return jsonResponse(result)
}

/**
 * Create a Stripe PaymentIntent for non-Pro users ($12 service fee).
 */
async function handleCreatePayment(userId: string): Promise<Response> {
  const stripe = getStripe()

  const paymentIntent = await stripe.paymentIntents.create({
    amount: SERVICE_FEE_CENTS,
    currency: 'usd',
    metadata: { user_id: userId, type: 'onward_ticket' },
  })

  return jsonResponse({ clientSecret: paymentIntent.client_secret })
}

/**
 * Book a hold order via Duffel.
 * Pro users: skip payment, enforced monthly limit (2/month).
 * Non-Pro users: verify Stripe payment first.
 */
async function handleBook(body: BookBody, userId: string): Promise<Response> {
  const { offerId, passenger, paymentIntentId } = body

  if (!offerId || !passenger) {
    return badRequest('Missing required fields: offerId, passenger')
  }

  if (!passenger.given_name || !passenger.family_name || !passenger.born_on || !passenger.gender || !passenger.email || !passenger.phone) {
    return badRequest('Missing passenger details: given_name, family_name, born_on, gender, email, phone')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passenger.email)) {
    return badRequest('Invalid email address')
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(passenger.born_on) || new Date(passenger.born_on) >= new Date()) {
    return badRequest('Invalid date of birth')
  }

  if (!/^off_[a-zA-Z0-9]+$/.test(offerId)) {
    return badRequest('Invalid offer ID')
  }

  const db = getDb()

  // Check Pro status from DB
  const userResult = await db`
    SELECT is_pro FROM user_profiles WHERE user_id = ${userId}
  `
  const isPro = userResult.length > 0 && userResult[0].is_pro === true

  if (isPro) {
    // Pro path: enforce monthly booking limit
    const countResult = await db`
      SELECT COUNT(*)::int as count FROM onward_bookings
      WHERE user_id = ${userId}
        AND booking_type = 'pro'
        AND created_at >= date_trunc('month', NOW())
    `
    const bookingsThisMonth = countResult[0]?.count || 0

    if (bookingsThisMonth >= PRO_MONTHLY_LIMIT) {
      // Pro limit reached — they can still pay $12 per ticket
      if (!paymentIntentId) {
        return errorResponse(
          `Monthly Pro booking limit reached (${PRO_MONTHLY_LIMIT}/month). You can still book by paying the $12 service fee.`,
          403,
          'BOOKING_LIMIT_REACHED'
        )
      }
      // Fall through to paid path below
    } else {
      // Pro booking: no payment needed
      return await createDuffelBooking(db, offerId, passenger, userId, null, 'pro')
    }
  }

  // Paid path: verify Stripe payment
  if (!paymentIntentId) {
    return badRequest('Payment required. Provide paymentIntentId.')
  }

  // Idempotency check for paid bookings
  const existing = await db`
    SELECT duffel_order_id, pnr, airline, origin, destination,
           departure_time, arrival_time, hold_expires_at, passenger_name, status
    FROM onward_bookings
    WHERE stripe_payment_intent_id = ${paymentIntentId}
      AND user_id = ${userId}
    LIMIT 1
  `
  if (existing.length > 0) {
    const row = existing[0]
    if (row.status === 'pending') return bookingInProgress()
    if (row.status === 'refunded') return paymentRefunded()
    return jsonResponse({
      bookingId: row.duffel_order_id,
      pnr: row.pnr,
      airline: row.airline,
      origin: row.origin,
      destination: row.destination,
      departureTime: row.departure_time,
      arrivalTime: row.arrival_time || null,
      expiresAt: row.hold_expires_at,
      passengerName: row.passenger_name,
    })
  }

  const stripe = getStripe()

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ['latest_charge'] })
  if (paymentIntent.status !== 'succeeded') {
    return errorResponse('Payment not completed', 400)
  }
  // The Stripe account is shared by several apps: only this user's own $12 onward-ticket
  // fee (created by create-payment above) pays for a booking. Before T-0556 any succeeded
  // payment on the account was accepted, and a failed Duffel booking would then refund it.
  if (
    paymentIntent.metadata?.type !== 'onward_ticket' ||
    paymentIntent.metadata?.user_id !== userId ||
    paymentIntent.amount !== SERVICE_FEE_CENTS ||
    paymentIntent.currency !== 'usd'
  ) {
    return errorResponse('This payment is not an onward ticket payment for your account', 400)
  }
  // A payment stays 'succeeded' after a refund, so without this check the fee refunded for a
  // failed booking could pay for the next one (T-1199). No charge to look at = not accepted.
  const charge = paymentIntent.latest_charge
  if (!charge || typeof charge !== 'object') {
    return errorResponse('This payment could not be checked. Please try again.', 400)
  }
  if (charge.refunded || charge.amount_refunded > 0) return paymentRefunded()
  if (charge.disputed) return errorResponse('This payment is disputed and cannot be used.', 400)

  // Claim the payment before anything is booked (T-1199): the unique index on the payment id
  // lets one request through, so two at the same moment can't get two bookings for one fee.
  // The placeholder values are replaced once the order exists.
  const claimed = await db`
    INSERT INTO onward_bookings (
      user_id, duffel_order_id, stripe_payment_intent_id, pnr, origin, destination,
      departure_time, hold_expires_at, passenger_name, amount_charged, status, booking_type
    ) VALUES (
      ${userId}, ${`pending_${paymentIntentId}`}, ${paymentIntentId}, '', '', '',
      NOW(), NOW(), '', ${SERVICE_FEE_CENTS}, 'pending', 'paid'
    )
    ON CONFLICT DO NOTHING
    RETURNING id
  `
  if (claimed.length === 0) return bookingInProgress()

  return await createDuffelBooking(db, offerId, passenger, userId, paymentIntentId, 'paid')
}

const bookingInProgress = () =>
  errorResponse('A booking for this payment is already being made. Please wait a moment, or reach us through the Contact page.', 409, 'BOOKING_IN_PROGRESS')

const paymentRefunded = () =>
  errorResponse('This payment was refunded. Please pay again to book.', 400)

/** Gives the payment back for another try: only while nothing was ordered with it. */
async function releasePaymentClaim(db: ReturnType<typeof getDb>, paymentIntentId: string | null) {
  if (!paymentIntentId) return
  await db`DELETE FROM onward_bookings WHERE stripe_payment_intent_id = ${paymentIntentId} AND status = 'pending'`
}

/**
 * Shared Duffel booking logic for both Pro and paid paths.
 * If bookingType is 'paid' and Duffel fails, refunds the Stripe payment.
 */
async function createDuffelBooking(
  db: ReturnType<typeof getDb>,
  offerId: string,
  passenger: BookBody['passenger'],
  userId: string,
  paymentIntentId: string | null,
  bookingType: 'pro' | 'paid',
): Promise<Response> {
  // Get the offer to find the passenger ID
  let offerPassengerId: string | undefined
  try {
    const offerRes = await duffelFetch(`/air/offers/${offerId}`)
    offerPassengerId = offerRes.data?.passengers?.[0]?.id
  } catch (offerError) {
    await releasePaymentClaim(db, paymentIntentId)
    throw offerError
  }
  if (!offerPassengerId) {
    await releasePaymentClaim(db, paymentIntentId)
    return errorResponse('Invalid offer: no passenger found', 400)
  }

  // Create hold order via Duffel
  let order: any
  try {
    const orderRes = await duffelFetch('/air/orders', {
      method: 'POST',
      body: {
        type: 'pay_later',
        selected_offers: [offerId],
        passengers: [{
          id: offerPassengerId,
          given_name: passenger.given_name,
          family_name: passenger.family_name,
          born_on: passenger.born_on,
          gender: passenger.gender,
          email: passenger.email,
          phone_number: passenger.phone,
          title: passenger.gender === 'm' ? 'mr' : 'ms',
          type: 'adult',
        }],
      },
    })
    order = orderRes
  } catch (duffelError) {
    console.error('Duffel order creation failed:', duffelError)

    // Refund Stripe payment if this was a paid booking
    if (bookingType === 'paid' && paymentIntentId) {
      // Marked first, so this payment can never be used again (T-1199)
      await db`UPDATE onward_bookings SET status = 'refunded' WHERE stripe_payment_intent_id = ${paymentIntentId}`
      try {
        const stripe = getStripe()
        await stripe.refunds.create({ payment_intent: paymentIntentId })
      } catch (refundError) {
        console.error('Stripe refund also failed:', refundError)
      }
      return errorResponse('Failed to create reservation. Your payment has been refunded.', 500)
    }

    return errorResponse('Failed to create reservation. Please try again.', 500)
  }

  // Extract flight details from the order
  const slices = order.data?.slices || []
  const firstSlice = slices[0]
  const firstSegment = firstSlice?.segments?.[0]
  const lastSegment = firstSlice?.segments?.[firstSlice.segments.length - 1]
  const departureTime = firstSegment?.departing_at || ''
  const arrivalTime = lastSegment?.arriving_at || ''
  const originCode = firstSegment?.origin?.iata_code || ''
  const destinationCode = lastSegment?.destination?.iata_code || ''
  const passengerName = `${passenger.given_name.trim()} ${passenger.family_name.trim()}`
  const amountCharged = bookingType === 'paid' ? SERVICE_FEE_CENTS : 0

  // Store booking in the database
  try {
    await db`
      INSERT INTO onward_bookings (
        user_id, duffel_order_id, stripe_payment_intent_id, duffel_offer_id, pnr,
        airline, origin, destination, departure_time, arrival_time, hold_expires_at,
        passenger_name, passenger_email, amount_charged, currency, status, booking_type
      ) VALUES (
        ${userId},
        ${order.data.id},
        ${paymentIntentId},
        ${offerId},
        ${order.data.booking_reference},
        ${order.data.owner?.name || 'Unknown'},
        ${originCode},
        ${destinationCode},
        ${departureTime},
        ${arrivalTime},
        ${order.data.payment_status?.payment_required_by || ''},
        ${passengerName},
        ${passenger.email},
        ${amountCharged},
        ${'USD'},
        ${'active'},
        ${bookingType}
      )
      ON CONFLICT (stripe_payment_intent_id) DO UPDATE SET
        duffel_order_id = EXCLUDED.duffel_order_id,
        duffel_offer_id = EXCLUDED.duffel_offer_id,
        pnr = EXCLUDED.pnr,
        airline = EXCLUDED.airline,
        origin = EXCLUDED.origin,
        destination = EXCLUDED.destination,
        departure_time = EXCLUDED.departure_time,
        arrival_time = EXCLUDED.arrival_time,
        hold_expires_at = EXCLUDED.hold_expires_at,
        passenger_name = EXCLUDED.passenger_name,
        passenger_email = EXCLUDED.passenger_email,
        status = EXCLUDED.status
      WHERE onward_bookings.user_id = EXCLUDED.user_id AND onward_bookings.status = 'pending'
    `
  } catch (dbError) {
    console.error('CRITICAL: Failed to store booking in database:', {
      duffelOrderId: order.data.id,
      pnr: order.data.booking_reference,
      paymentIntentId,
      userId,
      error: dbError,
    })
  }

  return jsonResponse({
    bookingId: order.data.id,
    pnr: order.data.booking_reference,
    airline: order.data.owner?.name,
    origin: originCode,
    destination: destinationCode,
    departureTime,
    arrivalTime,
    expiresAt: order.data.payment_status?.payment_required_by || null,
    passengerName,
  })
}
