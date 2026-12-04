import { describe, it, expect, beforeEach, vi } from 'vitest'
import '../__mocks__/db'
import '../__mocks__/stripe'
import { clearMockResults, getMockQueryLog, wasQueryMade, getQueriesMatching } from '../__mocks__/db'
import { mockStripe, webhookEvents } from '../__mocks__/stripe'
import { setMockEnv, clearMockEnv } from './setup.js'
import webhookHandler from '../webhook-stripe.mts'

const mockContext = {
  geo: { city: 'Bangkok' },
  ip: '127.0.0.1',
}

describe('webhook-stripe function', () => {
  beforeEach(() => {
    clearMockResults()
    clearMockEnv()
    vi.clearAllMocks()

    // Set required env vars
    setMockEnv('STRIPE_SECRET_KEY', 'sk_test_123')
    setMockEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test_123')
  })

  describe('request validation', () => {
    it('should return 405 for non-POST requests', async () => {
      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'GET',
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(405)
    })

    it('should return 500 when Stripe not configured', async () => {
      clearMockEnv()

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_123' },
        body: JSON.stringify({}),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(500)
    })

    it('should return 400 when signature is missing', async () => {
      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        body: JSON.stringify({}),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(400)
    })
  })

  describe('checkout.session.completed', () => {
    it('should activate Pro for user on successful checkout', async () => {
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123')
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.received).toBe(true)

      // Check that user was updated
      expect(wasQueryMade('UPDATE user_profiles')).toBe(true)
      expect(wasQueryMade('is_pro = true')).toBe(true)
    })

    it('should not update if user_id is missing in metadata', async () => {
      const event = {
        ...webhookEvents.checkoutCompleted('user-123', 'sub_123'),
        data: {
          object: {
            metadata: {},
            subscription: 'sub_123',
          },
        },
      }
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
      // No UPDATE should be made without user_id
      expect(wasQueryMade('UPDATE user_profiles')).toBe(false)
    })
  })

  describe('customer.subscription.updated', () => {
    it('should set isPro true for active subscription', async () => {
      const event = webhookEvents.subscriptionUpdated('active')
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
      expect(wasQueryMade('is_pro =')).toBe(true)
    })

    it('should set isPro true for trialing subscription', async () => {
      const event = webhookEvents.subscriptionUpdated('trialing')
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
    })

    it('should set isPro false for past_due subscription', async () => {
      const event = webhookEvents.subscriptionUpdated('past_due')
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
    })

    it('should set isPro false for canceled subscription', async () => {
      const event = webhookEvents.subscriptionUpdated('canceled')
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
    })
  })

  describe('customer.subscription.deleted', () => {
    it('should remove Pro status and clear subscription', async () => {
      const event = webhookEvents.subscriptionDeleted()
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(200)
      expect(wasQueryMade('is_pro = false')).toBe(true)
      expect(wasQueryMade('stripe_subscription_id = NULL')).toBe(true)
    })
  })

  describe('invoice.payment_failed', () => {
    it('should handle payment failure event', async () => {
      const event = webhookEvents.invoicePaymentFailed()
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.received).toBe(true)
      // Payment failed doesn't update the database directly
    })
  })

  describe('unhandled events', () => {
    it('should return success for unhandled event types', async () => {
      const event = {
        id: 'evt_unknown',
        type: 'some.other.event',
        data: { object: {} },
        created: Math.floor(Date.now() / 1000),
      }
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_valid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.received).toBe(true)
    })
  })

  describe('signature verification', () => {
    it('should return 400 when signature verification fails', async () => {
      mockStripe.webhooks.constructEvent.mockImplementationOnce(() => {
        throw new Error('Invalid signature')
      })

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_invalid' },
        body: JSON.stringify({}),
      })

      const response = await webhookHandler(req, mockContext as never)

      expect(response.status).toBe(400)
    })

    it('should accept a signature that matches STRIPE_WEBHOOK_SECRET_DIZID', async () => {
      setMockEnv('STRIPE_WEBHOOK_SECRET_DIZID', 'whsec_dizid')
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123')
      mockStripe.webhooks.constructEvent.mockImplementation((_body, _sig, secret) => {
        if (secret === 'whsec_dizid') return event
        throw new Error('Invalid signature')
      })

      const req = new Request('https://example.com/api/webhook/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': 'sig_dizid' },
        body: JSON.stringify(event),
      })

      const response = await webhookHandler(req, mockContext as never)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.received).toBe(true)
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(
        expect.anything(),
        'sig_dizid',
        'whsec_test_123',
      )
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(
        expect.anything(),
        'sig_dizid',
        'whsec_dizid',
      )
    })
  })

  // T-0695: a second Stripe endpoint (happyroam.dizid.com) signs with its own secret
  describe('second webhook signing secret (STRIPE_WEBHOOK_SECRET_NEW)', () => {
    const OLD_SECRET = 'whsec_test_123'
    const NEW_SECRET = 'whsec_fake_new'

    /** constructEvent accepts only `goodSecret` */
    function acceptOnly(goodSecret: string, event: unknown) {
      mockStripe.webhooks.constructEvent.mockImplementation((_body, _sig, secret) => {
        if (secret === goodSecret) return event
        throw new Error('No signatures found matching the expected signature for payload')
      })
    }

    function post(event: unknown) {
      return webhookHandler(new Request('https://example.com/api/webhook/stripe', {
        method: 'POST', headers: { 'stripe-signature': 't=1,v1=fake' }, body: JSON.stringify(event),
      }), mockContext as never)
    }

    /** Everything the function wrote to the console during the call */
    function captureLogs() {
      const lines: string[] = []
      const record = (...args: unknown[]) => { lines.push(args.map(String).join(' ')) }
      const logSpy = vi.spyOn(console, 'log').mockImplementation(record)
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(record)
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(record)
      return {
        text: () => lines.join('\n'),
        restore: () => {
          logSpy.mockRestore()
          // error/warn go back to the quiet stubs from src/test/setup.ts
          errorSpy.mockImplementation(() => {})
          warnSpy.mockImplementation(() => {})
        },
      }
    }

    it('the old secret alone still works, and the log names it', async () => {
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123')
      acceptOnly(OLD_SECRET, event)
      const logs = captureLogs()
      const response = await post(event)
      logs.restore()

      expect(response.status).toBe(200)
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledTimes(1)
      expect(logs.text()).toContain('Stripe webhook signature matched STRIPE_WEBHOOK_SECRET')
      expect(logs.text()).not.toContain(OLD_SECRET)
    })

    it('accepts the new secret when the old one does not match, without logging either secret', async () => {
      setMockEnv('STRIPE_WEBHOOK_SECRET_NEW', NEW_SECRET)
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123')
      acceptOnly(NEW_SECRET, event)
      const logs = captureLogs()
      const response = await post(event)
      logs.restore()

      expect(response.status).toBe(200)
      expect(mockStripe.webhooks.constructEvent).toHaveBeenNthCalledWith(1, expect.anything(), 't=1,v1=fake', OLD_SECRET)
      expect(mockStripe.webhooks.constructEvent).toHaveBeenNthCalledWith(2, expect.anything(), 't=1,v1=fake', NEW_SECRET)
      expect(logs.text()).toContain('Stripe webhook signature matched STRIPE_WEBHOOK_SECRET_NEW')
      expect(logs.text()).not.toContain(OLD_SECRET)
      expect(logs.text()).not.toContain(NEW_SECRET)
      expect(logs.text()).not.toContain('t=1,v1=fake')
    })

    it('rejects with 400 and processes nothing when neither secret matches', async () => {
      setMockEnv('STRIPE_WEBHOOK_SECRET_NEW', NEW_SECRET)
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123')
      acceptOnly('whsec_someone_else', event)
      const logs = captureLogs()
      const response = await post(event)
      logs.restore()

      expect(response.status).toBe(400)
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledTimes(2)
      expect(getMockQueryLog()).toHaveLength(0)
      expect(logs.text()).not.toContain(OLD_SECRET)
      expect(logs.text()).not.toContain(NEW_SECRET)
      expect(logs.text()).not.toContain('t=1,v1=fake')
    })

    it('with no signing secret set at all it refuses (500, not configured)', async () => {
      clearMockEnv()
      setMockEnv('STRIPE_SECRET_KEY', 'sk_test_123')
      const response = await post({})
      expect(response.status).toBe(500)
      expect(mockStripe.webhooks.constructEvent).not.toHaveBeenCalled()
    })
  })

  describe('shared Stripe account and old subscriptions', () => {
    const send = async (event: unknown) => {
      mockStripe.webhooks.constructEvent.mockReturnValueOnce(event)
      return webhookHandler(new Request('https://example.com/api/webhook/stripe', {
        method: 'POST', headers: { 'stripe-signature': 'sig_valid' }, body: JSON.stringify(event),
      }), mockContext as never)
    }

    it('turns Pro on only for the user whose own Stripe customer paid', async () => {
      await send(webhookEvents.checkoutCompleted('user-123', 'sub_mock123'))
      const [update] = getQueriesMatching('UPDATE user_profiles')
      expect(update.query).toContain('stripe_customer_id =')
      expect(update.values).toContain('user-123')
      expect(update.values).toContain('cus_mock123')
    })

    it("ignores another app's one-off checkout that names a user id", async () => {
      const event = webhookEvents.checkoutCompleted('user-123', 'sub_mock123') as { data: { object: Record<string, unknown> } }
      event.data.object.mode = 'payment'
      const response = await send(event)
      expect(response.status).toBe(200)
      expect(wasQueryMade('UPDATE user_profiles')).toBe(false)
    })

    it("an OLD subscription's update or deletion only touches that subscription", async () => {
      await send(webhookEvents.subscriptionUpdated('canceled'))
      await send(webhookEvents.subscriptionDeleted())
      const updates = getQueriesMatching('UPDATE user_profiles')
      expect(updates).toHaveLength(2)
      for (const u of updates) {
        expect(u.query).toContain('stripe_subscription_id =')
        expect(u.values).toContain('sub_mock123')
      }
    })
  })
})
