// The one-off Trip Pass: checkout, granting after payment, and ending by itself (T-1540)
import { describe, it, expect, beforeEach, vi } from 'vitest'
import '../__mocks__/db'
import '../__mocks__/stripe'
import { clearMockResults, getQueriesMatching, setMockQueryResult, wasQueryMade } from '../__mocks__/db'
import { createMockWebhookEvent, mockStripe, resetStripeMocks } from '../__mocks__/stripe'
import { setMockEnv, clearMockEnv } from './setup.js'
import { createMockRequest } from './helpers.js'
import { rowHasPro } from '../lib/pro-access.mts'
import subscriptionHandler from '../subscription.mts'
import webhookHandler from '../webhook-stripe.mts'
import userHandler from '../user.mts'

const context = {} as never
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString()
const freeUser = { user_id: 'user-123', is_pro: false, trip_pass_until: null, stripe_customer_id: 'cus_1', stripe_subscription_id: null }

const paidPass = {
  id: 'cs_pass_1',
  mode: 'payment',
  payment_status: 'paid',
  payment_intent: 'pi_1',
  amount_total: 1290,
  currency: 'usd',
  customer: 'cus_1',
  subscription: null,
  metadata: { user_id: 'user-123', product: 'happyroam_trip_pass' },
}

function sendEvent(session: Record<string, unknown>) {
  mockStripe.webhooks.constructEvent.mockReturnValueOnce(createMockWebhookEvent('checkout.session.completed', session))
  return webhookHandler(new Request('https://example.com/api/webhook/stripe', {
    method: 'POST', headers: { 'stripe-signature': 'sig' }, body: '{}',
  }), context)
}

const buy = (action: string) =>
  subscriptionHandler(createMockRequest('POST', '/api/subscription', { headers: { 'x-user-id': 'user-123' }, body: { action } }), context)

beforeEach(() => {
  clearMockResults()
  clearMockEnv()
  vi.clearAllMocks()
  resetStripeMocks()
  setMockEnv('STRIPE_SECRET_KEY', 'sk_test_123')
  setMockEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test_123')
  setMockEnv('STRIPE_PRO_PRICE_ID', 'price_pro')
  setMockEnv('STRIPE_TRIP_PASS_PRICE_ID', 'price_pass')
})

describe('who has Pro', () => {
  it.each([
    ['free', { is_pro: false, trip_pass_until: null }, false],
    ['monthly', { is_pro: true, trip_pass_until: null }, true],
    ['running pass', { is_pro: false, trip_pass_until: inDays(1) }, true],
    ['ended pass', { is_pro: false, trip_pass_until: inDays(-1) }, false],
    ['monthly with an ended pass', { is_pro: true, trip_pass_until: inDays(-1) }, true],
    ['no profile', undefined, false],
  ])('%s', (_name, row, expected) => expect(rowHasPro(row)).toBe(expected))

  it('tells the app about a running pass', async () => {
    setMockQueryResult('SELECT * FROM user_profiles', [{ ...freeUser, trip_pass_until: inDays(5) }])
    const response = await userHandler(createMockRequest('GET', '/api/user', { headers: { 'x-user-id': 'user-123' } }), context)
    expect((await response.json()).is_pro).toBe(true)
  })
})

describe('Trip Pass checkout', () => {
  it('opens a one-time card payment with the pass price', async () => {
    setMockQueryResult('SELECT * FROM user_profiles', [freeUser])
    expect((await buy('create-trip-pass-checkout')).status).toBe(200)
    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [{ price: 'price_pass', quantity: 1 }],
      metadata: { user_id: 'user-123', product: 'happyroam_trip_pass' },
    }))
  })

  it('refuses without the price setting, and monthly Pro still works', async () => {
    clearMockEnv()
    setMockEnv('STRIPE_SECRET_KEY', 'sk_test_123')
    setMockEnv('STRIPE_PRO_PRICE_ID', 'price_pro')
    setMockQueryResult('SELECT * FROM user_profiles', [freeUser])
    expect((await buy('create-trip-pass-checkout')).status).toBe(503)
    expect(mockStripe.checkout.sessions.create).not.toHaveBeenCalled()
    expect((await buy('create-checkout')).status).toBe(200)
    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(expect.objectContaining({ mode: 'subscription' }))
  })

  it.each([
    ['a monthly member', { ...freeUser, is_pro: true }],
    ['someone with a running pass', { ...freeUser, trip_pass_until: inDays(30) }],
  ])('refuses %s', async (_name, user) => {
    setMockQueryResult('SELECT * FROM user_profiles', [user])
    expect((await buy('create-trip-pass-checkout')).status).toBe(409)
    expect((await buy('create-checkout')).status).toBe(409)
    expect(mockStripe.checkout.sessions.create).not.toHaveBeenCalled()
  })
})

describe('Trip Pass webhook', () => {
  it('gives 90 days for a paid pass and leaves the subscription fields alone', async () => {
    setMockQueryResult('INSERT INTO trip_passes', [{ trip_pass_until: inDays(90) }])
    expect((await sendEvent(paidPass)).status).toBe(200)
    const [grant] = getQueriesMatching('INSERT INTO trip_passes')
    expect(grant.query).toContain("INTERVAL '90 days'")
    expect(grant.query).not.toMatch(/is_pro|stripe_subscription_id/)
    expect(grant.values).toEqual(['cs_pass_1', 'pi_1', 1290, 'usd', 'user-123'])
  })

  it('accepts a repeated event without an error', async () => {
    setMockQueryResult('INSERT INTO trip_passes', [])
    setMockQueryResult('FROM trip_passes', [{ found: 1 }])
    expect((await sendEvent(paidPass)).status).toBe(200)
  })

  it('answers with an error when no profile exists, so Stripe tries again', async () => {
    expect((await sendEvent(paidPass)).status).toBe(400)
  })

  it.each([
    ['not paid yet', { ...paidPass, payment_status: 'unpaid' }],
    ['a payment of another app', { ...paidPass, metadata: { user_id: 'user-123' } }],
  ])('ignores a checkout that is %s', async (_name, session) => {
    expect((await sendEvent(session)).status).toBe(200)
    expect(wasQueryMade('user_profiles')).toBe(false)
  })
})
