// The other webhook tests mock Stripe's signature check. These use the real one,
// with a made-up secret and a locally signed event (no Stripe call).
import { describe, it, expect, beforeEach } from 'vitest'
import '../__mocks__/db'
import Stripe from 'stripe'
import { clearMockResults, wasQueryMade } from '../__mocks__/db'
import { setMockEnv, clearMockEnv } from './setup.js'
import webhookHandler from '../webhook-stripe.mts'

const SECRET = 'whsec_local_signature_test'
const stripe = new Stripe('sk_test_not_a_real_key')

const payload = JSON.stringify({
  id: 'evt_local',
  type: 'checkout.session.completed',
  data: { object: { mode: 'subscription', metadata: { user_id: 'user-1' }, customer: 'cus_1', subscription: 'sub_1' } },
})

function post(secret: string) {
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
  const req = new Request('https://example.com/api/webhook/stripe', {
    method: 'POST',
    headers: { 'stripe-signature': signature },
    body: payload,
  })
  return webhookHandler(req, {} as never)
}

describe('webhook-stripe real signature check', () => {
  beforeEach(() => {
    clearMockResults()
    clearMockEnv()
    setMockEnv('STRIPE_SECRET_KEY', 'sk_test_not_a_real_key')
    setMockEnv('STRIPE_WEBHOOK_SECRET', SECRET)
  })

  it('accepts a correctly signed checkout event and turns Pro on', async () => {
    const response = await post(SECRET)
    expect(response.status).toBe(200)
    expect(wasQueryMade('UPDATE user_profiles')).toBe(true)
  })

  it('rejects an event signed with another secret and writes nothing', async () => {
    const response = await post('whsec_someone_else')
    expect(response.status).toBe(400)
    expect(wasQueryMade('UPDATE user_profiles')).toBe(false)
  })
})
