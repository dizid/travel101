import type { Context, Config } from '@netlify/functions'
import Stripe from 'stripe'
import { getDb } from './lib/db.mts'
import { requireAuth } from './lib/auth.mts'
import { getBaseUrl } from './lib/site.mts'
import { activeTripPassEnd, rowHasPro } from './lib/pro-access.mts'
import { TRIP_PASS_PRODUCT } from './lib/trip-pass.mts'

function getStripe() {
  const secretKey = Netlify.env.get('STRIPE_SECRET_KEY')
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY not configured')
  }
  return new Stripe(secretKey, { apiVersion: '2024-12-18.acacia' })
}

export default async (req: Request, context: Context) => {
  const db = await getDb()
  let userId: string
  try {
    userId = await requireAuth(req)
  } catch (response) {
    return response as Response
  }

  try {
    const stripe = getStripe()

    switch (req.method) {
      case 'POST': {
        const body = await req.json()
        const { action, email } = body

        // Two ways to buy Pro: the monthly plan, or the one-off 90-day Trip Pass (T-1540)
        if (action === 'create-checkout' || action === 'create-trip-pass-checkout') {
          const isTripPass = action === 'create-trip-pass-checkout'
          // Get or create user profile
          let userResult = await db`
            SELECT * FROM user_profiles WHERE user_id = ${userId}
          `

          if (userResult.length === 0) {
            // Create user profile if it doesn't exist
            userResult = await db`
              INSERT INTO user_profiles (user_id, prefs, is_pro)
              VALUES (${userId}, '{}', false)
              RETURNING *
            `
          }

          const user = userResult[0]

          // Already Pro: never open a second subscription (a new 7-day trial, then billed twice).
          // Happens when a Pro user signs in through a 'Start Free Trial' / 'Upgrade' link.
          // The same goes for a running Trip Pass: nobody should pay for days they already have.
          if (rowHasPro(user)) {
            return new Response(JSON.stringify({ error: 'You already have HappyRoam Pro', alreadyPro: true }), {
              status: 409,
              headers: { 'Content-Type': 'application/json' },
            })
          }

          let customerId = user.stripe_customer_id

          if (!customerId) {
            const customer = await stripe.customers.create({
              email: email || undefined,
              metadata: { user_id: userId as string },
            })
            customerId = customer.id

            await db`
              UPDATE user_profiles SET stripe_customer_id = ${customerId} WHERE user_id = ${userId}
            `
          }

          const priceId = Netlify.env.get(isTripPass ? 'STRIPE_TRIP_PASS_PRICE_ID' : 'STRIPE_PRO_PRICE_ID')
          if (!priceId) {
            if (isTripPass) {
              return new Response(JSON.stringify({ error: 'The Trip Pass is not on sale right now. You have not been charged.' }), {
                status: 503,
                headers: { 'Content-Type': 'application/json' },
              })
            }
            return new Response(JSON.stringify({ error: 'Price not configured' }), {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            })
          }

          const baseUrl = getBaseUrl()

          // A member whose renewal failed has is_pro = false but keeps their subscription id.
          // A new checkout would open a SECOND subscription while Stripe keeps retrying the
          // first (possible double charge), so send them to the billing page to fix the card
          // instead (T-0572). If Stripe can't be asked, the checkout goes ahead as before.
          let hadSubscription = Boolean(user.stripe_subscription_id)
          let paymentProblem = false
          if (user.stripe_subscription_id) {
            try {
              const current = await stripe.subscriptions.retrieve(user.stripe_subscription_id)
              paymentProblem = current.status === 'past_due' || current.status === 'unpaid'
            } catch (lookupError) {
              console.error('Checkout: could not read the current subscription:', lookupError instanceof Error ? lookupError.message : lookupError)
            }
          }
          if (paymentProblem) {
            // Never fall through to a new checkout here (T-0577): that is the second
            // subscription this guard exists to prevent.
            try {
              const portal = await stripe.billingPortal.sessions.create({
                customer: customerId,
                return_url: `${baseUrl}/dashboard`,
              })
              return new Response(JSON.stringify({ url: portal.url, billingPortal: true }), {
                headers: { 'Content-Type': 'application/json' },
              })
            } catch (portalError) {
              console.error('Checkout: could not open the billing page:', portalError instanceof Error ? portalError.message : portalError)
              return new Response(JSON.stringify({
                error: "Your last Pro payment didn't go through. Please update your card from the billing page in your dashboard, or reach us through the Contact page.",
                paymentProblem: true,
              }), {
                status: 409,
                headers: { 'Content-Type': 'application/json' },
              })
            }
          }

          if (isTripPass) {
            const passSession = await stripe.checkout.sessions.create({
              customer: customerId,
              mode: 'payment',
              // Cards only (Apple Pay and Google Pay included): paid at once, so Pro can start at once
              payment_method_types: ['card'],
              line_items: [{ price: priceId, quantity: 1 }],
              success_url: `${baseUrl}/dashboard?upgrade=trip-pass-success`,
              cancel_url: `${baseUrl}/dashboard?upgrade=canceled`,
              // The webhook gives the 90 days from this metadata
              metadata: { user_id: userId, product: TRIP_PASS_PRODUCT },
            })
            return new Response(JSON.stringify({ url: passSession.url }), {
              headers: { 'Content-Type': 'application/json' },
            })
          }

          // The 7-day trial is for first-time members only (T-0572): every checkout used to
          // add one, so cancelling before day 7 and starting again gave Pro for free forever.
          // (A cancelled subscription's id is cleared, so ask Stripe for this customer's
          // history; when Stripe can't be asked, keep the trial rather than block a buyer.)
          if (!hadSubscription) {
            try {
              const previous = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 1 })
              hadSubscription = previous.data.length > 0
            } catch (listError) {
              console.error('Checkout: could not read subscription history:', listError instanceof Error ? listError.message : listError)
            }
          }

          const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${baseUrl}/dashboard?upgrade=success`,
            cancel_url: `${baseUrl}/dashboard?upgrade=canceled`,
            metadata: {
              user_id: userId as string,
              plugaff_ref: (req.headers.get('cookie') || '').match(/plugaff_ref=([^;]+)/)?.[1] || '',
              plugaff_app: 'happyroam',
            },
            ...(hadSubscription ? {} : { subscription_data: { trial_period_days: 7 } }),
          })

          return new Response(JSON.stringify({ url: session.url }), {
            headers: { 'Content-Type': 'application/json' },
          })
        }

        if (action === 'create-portal') {
          const userResult = await db`
            SELECT stripe_customer_id FROM user_profiles WHERE user_id = ${userId}
          `
          if (userResult.length === 0 || !userResult[0].stripe_customer_id) {
            return new Response(JSON.stringify({ error: 'No subscription found' }), {
              status: 404,
              headers: { 'Content-Type': 'application/json' },
            })
          }

          const baseUrl = getBaseUrl()
          const session = await stripe.billingPortal.sessions.create({
            customer: userResult[0].stripe_customer_id,
            return_url: `${baseUrl}/dashboard`,
          })

          return new Response(JSON.stringify({ url: session.url }), {
            headers: { 'Content-Type': 'application/json' },
          })
        }

        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      case 'GET': {
        const userResult = await db`
          SELECT is_pro, trip_pass_until, stripe_subscription_id FROM user_profiles WHERE user_id = ${userId}
        `
        if (userResult.length === 0) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          })
        }

        const user = userResult[0]
        let subscription = null

        if (user.stripe_subscription_id) {
          try {
            const sub = await stripe.subscriptions.retrieve(user.stripe_subscription_id)
            subscription = {
              status: sub.status,
              currentPeriodEnd: new Date(sub.current_period_end * 1000).toISOString(),
              cancelAtPeriodEnd: sub.cancel_at_period_end,
            }
          } catch (e) {
            console.error('Failed to fetch subscription:', e)
          }
        }

        return new Response(
          JSON.stringify({
            isPro: rowHasPro(user),
            tripPassUntil: activeTripPassEnd(user)?.toISOString() ?? null,
            subscription,
          }),
          {
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }

      default:
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' },
        })
    }
  } catch (error) {
    console.error('Subscription function error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

