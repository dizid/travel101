import { describe, it, expect, beforeEach, vi } from 'vitest'
import '../__mocks__/db'
import '../__mocks__/anthropic'
import { setMockQueryResult, clearMockResults, mockSql } from '../__mocks__/db'
import { mockAnthropic, setMockAIJsonResponse, resetAnthropicMocks } from '../__mocks__/anthropic'
import { setMockEnv, clearMockEnv, mockFetch } from './setup.js'
import { createMockRequest, parseResponse } from './helpers.js'
import { resetRateLimitsForTests } from '../lib/rate-limit.mts'

const stripePayment = vi.hoisted(() => ({ retrieve: vi.fn() }))
vi.mock('stripe', () => ({ default: vi.fn(() => ({ paymentIntents: stripePayment })) }))

import itineraryHandler from '../itinerary.mts'
import alertsHandler from '../alerts.mts'
import matchesHandler from '../matches.mts'
import heritageHandler from '../heritage.mts'
import attractionsHandler from '../attractions.mts'
import weatherHandler from '../weather.mts'
import onwardHandler from '../onward-ticket.mts'

// Holes closed in the T-1199 security review (Jan 2 2027)
const context = { geo: { city: 'Bangkok' }, ip: '198.51.100.9' } as never
const signedIn = { 'x-user-id': 'user-123' }

beforeEach(() => {
  clearMockResults()
  clearMockEnv()
  vi.clearAllMocks()
  resetAnthropicMocks()
  resetRateLimitsForTests()
  mockFetch.mockReset()
  setMockEnv('DATABASE_URL', 'postgresql://test:test@localhost/test')
  setMockEnv('ANTHROPIC_API_KEY', 'test-key')
})

describe('AI trip planner input', () => {
  const generate = (body: Record<string, unknown>) =>
    itineraryHandler(createMockRequest('POST', '/api/itinerary', { headers: signedIn, body: { action: 'generate', ...body } }), context)

  beforeEach(() => {
    setMockQueryResult('SELECT is_pro', [{ is_pro: true }])
    setMockQueryResult('INSERT INTO itineraries', [{ id: 'itin-ai' }])
    setMockQueryResult('INSERT INTO itinerary_days', [{ id: 'day-1' }])
    setMockAIJsonResponse({ name: 'Trip', days: [], tips: [] })
  })

  it('refuses a trip length outside 1-30 days without an AI call', async () => {
    for (const duration of [0, -1, 31, 1.5, 1e9, 'x'.repeat(5000), undefined]) {
      expect((await generate({ duration })).status).toBe(400)
    }
    expect(mockAnthropic.messages.create).not.toHaveBeenCalled()
  })

  it('keeps the paid prompt small whatever the browser or the saved profile holds', async () => {
    const big = Array.from({ length: 500 }, () => 'z'.repeat(5000))
    setMockQueryResult('SELECT prefs', [{ prefs: { groupType: 'z'.repeat(5000) } }])
    const response = await generate({
      duration: 7, destinations: big, interests: big, travelStyle: big, tripFocus: big,
      budget: 'z'.repeat(5000), budgetMode: 'z'.repeat(5000), travelPace: 'constructor',
    })
    expect(response.status).toBe(201)
    const prompt = mockAnthropic.messages.create.mock.calls[0][0].messages[0].content as string
    expect(prompt.length).toBeLessThan(8000)
    expect(prompt).toContain('BUDGET MODE: COMFORT')
    expect(prompt).toContain('TRAVEL PACE: MODERATE')
  })

  it('stops a loop of requests from one member', async () => {
    const statuses: number[] = []
    for (let i = 0; i < 6; i++) statuses.push((await generate({ duration: 3 })).status)
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429])
  })
})

describe('error answers', () => {
  it.each([
    ['alerts', alertsHandler], ['matches', matchesHandler], ['itinerary', itineraryHandler],
  ])('%s never shows a database error text', async (name, handler) => {
    mockSql.mockRejectedValueOnce(new Error('column "secret_col" of relation "user_profiles" does not exist'))
    const response = await handler(createMockRequest('GET', `/api/${name}`, { headers: signedIn }), context)
    expect(response.status).toBe(500)
    expect((await parseResponse<{ error: string }>(response)).error).toBe('Internal server error')
  })
})

describe('visa reminders', () => {
  it('refuses an expiry date that would create thousands of reminders', async () => {
    setMockQueryResult('SELECT is_pro', [{ is_pro: true }])
    const response = await alertsHandler(createMockRequest('POST', '/api/alerts', {
      headers: signedIn,
      body: { action: 'setup-visa', visaType: 'dtv', entryDate: '2027-01-01', visaExpiryDate: '9999-12-31' },
    }), context)
    expect(response.status).toBe(400)
  })
})

describe('Pro-only tips and secrets', () => {
  const place = { id: 'p1', slug: 'x', name: 'X', description: '', categories: {}, place_type: 'heritage', metadata: {} }
  const tip = { id: 't1', tip_type: 'timing', title: 'Tip', content: 'PRO TIP TEXT', is_pro_only: true, sort_order: 0 }
  const secret = { id: 's1', secret_type: 'spot', title: 'Secret', content: 'PRO SECRET TEXT', location_hint: 'PRO HINT', is_pro_only: true, sort_order: 0 }

  const pages = [
    ['heritage', heritageHandler, '/api/heritage/x'],
    ['attractions', attractionsHandler, '/api/attractions/x?include=all'],
  ] as const

  beforeEach(() => {
    setMockQueryResult('FROM attractions', [place])
    setMockQueryResult('FROM attraction_tips', [tip])
    setMockQueryResult('FROM attraction_secrets', [secret])
  })

  it.each(pages)('%s: no text for signed-out and free callers', async (_name, handler, path) => {
    setMockQueryResult('SELECT is_pro', [{ is_pro: false }])
    for (const headers of [{}, signedIn]) {
      const text = await (await handler(createMockRequest('GET', path, { headers }), context)).text()
      expect(text).toContain('"title":"Secret"')
      expect(text).not.toMatch(/PRO (TIP|SECRET|HINT)/)
    }
  })

  it.each(pages)('%s: full text for Pro members', async (_name, handler, path) => {
    setMockQueryResult('SELECT is_pro', [{ is_pro: true }])
    const text = await (await handler(createMockRequest('GET', path, { headers: signedIn }), context)).text()
    expect(text).toContain('PRO TIP TEXT')
    expect(text).toContain('PRO HINT')
  })
})

describe('weather lookups', () => {
  it('accepts place names only', async () => {
    setMockEnv('WEATHERAPI_KEY', 'test-key')
    for (const location of ['auto:ip', '13.7,100.5', 'x'.repeat(61), 'a&key=b', '../x']) {
      const response = await weatherHandler(createMockRequest('GET', `/api/weather?location=${encodeURIComponent(location)}`), context)
      expect(response.status).toBe(400)
    }
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('still accepts the names the site uses', async () => {
    for (const location of ['koh_samui', 'chiang-mai', 'Nakhon Si Thammarat', 'Bangkok, Thailand', 'กรุงเทพ']) {
      const response = await weatherHandler(createMockRequest('GET', `/api/weather?location=${encodeURIComponent(location)}`), context)
      expect(response.status).toBe(200)
    }
  })
})

describe('onward ticket payment', () => {
  const payment = (charge: unknown) => stripePayment.retrieve.mockResolvedValue({
    id: 'pi_1', status: 'succeeded', amount: 1200, currency: 'usd',
    metadata: { user_id: 'user-123', type: 'onward_ticket' }, latest_charge: charge,
  })
  const good = { refunded: false, amount_refunded: 0, disputed: false }
  const book = () => onwardHandler(createMockRequest('POST', '/api/onward-ticket', {
    headers: signedIn,
    body: {
      action: 'book', offerId: 'off_abc', paymentIntentId: 'pi_1',
      passenger: { given_name: 'A', family_name: 'B', born_on: '1990-01-01', gender: 'f', email: 'a@example.com', phone: '+66800000000' },
    },
  }), context)

  beforeEach(() => {
    setMockEnv('DUFFEL_API_TOKEN', 'duffel_live_test')
    setMockEnv('STRIPE_SECRET_KEY', 'test-key')
  })

  it('refuses a refunded, disputed or uncheckable payment', async () => {
    for (const charge of [{ ...good, refunded: true }, { ...good, amount_refunded: 500 }, { ...good, disputed: true }, null, 'ch_1']) {
      payment(charge)
      expect((await book()).status).toBe(400)
    }
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('books nothing when another request already claimed the payment', async () => {
    payment(good)
    setMockQueryResult('INSERT INTO onward_bookings', [])
    expect((await book()).status).toBe(409)
    setMockQueryResult('FROM onward_bookings', [{ status: 'pending' }])
    expect((await book()).status).toBe(409)
    setMockQueryResult('FROM onward_bookings', [{ status: 'refunded' }])
    expect((await book()).status).toBe(400)
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('gives the payment back when the offer is gone before anything is ordered', async () => {
    payment(good)
    setMockQueryResult('INSERT INTO onward_bookings', [{ id: 'claim-1' }])
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404, text: () => Promise.resolve('gone') })
    expect((await book()).status).toBe(500)
    expect(mockSql.mock.calls.some(call => call[0].join('').includes('DELETE FROM onward_bookings'))).toBe(true)
  })
})
