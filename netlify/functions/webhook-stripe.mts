import type { Context, Config } from '@netlify/functions'
import Stripe from 'stripe'
import { getDb } from './lib/db.mts'
import { grantTripPass, isPaidTripPass } from './lib/trip-pass.mts'
import { methodNotAllowed, serverError, badRequest, rawJsonResponse } from './lib/responses.mts'

// Signing secrets, tried in this order. One Stripe endpoint per URL, each with
// its own secret: STRIPE_WEBHOOK_SECRET (the live endpoint, since Dec 31 2026 at
// https://happyroam.dizid.com/api/webhook/stripe), the optional
// STRIPE_WEBHOOK_SECRET_NEW (a second endpoint, if one is ever added),
// and STRIPE_WEBHOOK_SECRET_DIZID (earlier name for that second secret, still accepted).
const WEBHOOK_SECRET_NAMES = [
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_WEBHOOK_SECRET_NEW',
  'STRIPE_WEBHOOK_SECRET_DIZID',
] as const

/** The configured signing secrets with their env var names (first one wins on duplicates) */
function webhookSecretsFromEnv(): Array<{ name: string; secret: string }> {
  const seen = new Set<string>()
  const secrets: Array<{ name: string; secret: string }> = []
  for (const name of WEBHOOK_SECRET_NAMES) {
    const secret = Netlify.env.get(name)?.trim()
    if (secret && !seen.has(secret)) {
      seen.add(secret)
      secrets.push({ name, secret })
    }
  }
  return secrets
}

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') {
    return methodNotAllowed()
  }

  const secretKey = Netlify.env.get('STRIPE_SECRET_KEY')
  const webhookSecrets = webhookSecretsFromEnv()

  if (!secretKey || webhookSecrets.length === 0) {
    console.error('Stripe not configured')
    return serverError('Webhook not configured')
  }

  const stripe = new Stripe(secretKey, { apiVersion: '2024-12-18.acacia' })
  const signature = req.headers.get('stripe-signature')

  if (!signature) {
    return badRequest('Missing signature')
  }

  try {
    const body = await req.text()
    let event: Stripe.Event | undefined
    let lastError: unknown
    for (const { name, secret } of webhookSecrets) {
      try {
        event = stripe.webhooks.constructEvent(body, signature, secret)
        // Only the env var's name, never the secret or the signature
        console.log(`Stripe webhook signature matched ${name}`)
        break
      } catch (e) {
        lastError = e
      }
    }
    if (!event) {
      // Same 400 as before; log only the reason, not the signature header or body
      console.error('Stripe webhook signature matched no configured secret:', lastError instanceof Error ? lastError.message : 'unknown error')
      return badRequest('Webhook error')
    }
    const db = await getDb()

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session

        // One-off Trip Pass: its own 90 days, separate from any subscription (T-1540)
        if (isPaidTripPass(session)) {
          const outcome = await grantTripPass(db, session)
          console.log(`Trip Pass ${outcome} for checkout ${session.id}`)
          break
        }

        const userId = session.metadata?.user_id
        const subscriptionId = session.subscription as string
        const customerId = session.customer as string

        // The Stripe account is shared with other apps and every app's checkouts
        // arrive here: only a subscription checkout by this user's own HappyRoam
        // customer (create-checkout always sets it) turns Pro on.
        if (userId && subscriptionId && customerId && session.mode === 'subscription') {
          await db`
            UPDATE user_profiles
            SET is_pro = true, stripe_subscription_id = ${subscriptionId}, updated_at = NOW()
            WHERE user_id = ${userId} AND stripe_customer_id = ${customerId}
          `
          console.log(`Pro activated for user ${userId}`)
        }
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        const isPro = ['active', 'trialing'].includes(subscription.status)

        // Only the member's current subscription: a late event from an OLD one
        // (e.g. its final cancellation) must not switch off a newer paid one.
        await db`
          UPDATE user_profiles
          SET is_pro = ${isPro}, updated_at = NOW()
          WHERE stripe_customer_id = ${customerId}
            AND (stripe_subscription_id = ${subscription.id} OR stripe_subscription_id IS NULL)
        `
        console.log(`Subscription updated for customer ${customerId}: isPro=${isPro}`)
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        await db`
          UPDATE user_profiles
          SET is_pro = false, stripe_subscription_id = NULL, updated_at = NOW()
          WHERE stripe_customer_id = ${customerId}
            AND (stripe_subscription_id = ${subscription.id} OR stripe_subscription_id IS NULL)
        `
        console.log(`Subscription canceled for customer ${customerId}`)
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const customerId = invoice.customer as string
        console.warn(`Payment failed for customer ${customerId}`)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return rawJsonResponse({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return badRequest('Webhook error')
  }
}

