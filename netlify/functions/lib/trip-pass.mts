import type Stripe from 'stripe'
import type { getDb } from './db.mts'

/** Written in the checkout's metadata, so the webhook knows the payment is a Trip Pass. */
export const TRIP_PASS_PRODUCT = 'happyroam_trip_pass'

/**
 * A paid Trip Pass checkout of this app. The Stripe account is shared: one-off payments of
 * other apps arrive at the same webhook and must never give Pro here.
 */
export function isPaidTripPass(session: Stripe.Checkout.Session): boolean {
  return session.mode === 'payment'
    && session.payment_status === 'paid'
    && session.metadata?.product === TRIP_PASS_PRODUCT
    && Boolean(session.metadata?.user_id)
}

/**
 * Adds 90 days of Pro for one paid checkout. One SQL statement, so it can't half happen:
 * a repeated event finds its session id already in trip_passes and adds nothing. Days are
 * added after a pass that is still running, so someone who pays twice gets both.
 * Throws when there is no profile to give it to: the webhook then answers with an error and
 * Stripe sends the event again, instead of a payment that silently gives nothing.
 */
export async function grantTripPass(
  db: ReturnType<typeof getDb>,
  session: Stripe.Checkout.Session,
): Promise<'granted' | 'already-granted'> {
  const userId = session.metadata?.user_id as string
  const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null

  const granted = await db`
    WITH new_pass AS (
      INSERT INTO trip_passes (stripe_session_id, user_id, stripe_payment_intent_id, amount_cents, currency)
      SELECT ${session.id}, p.user_id, ${paymentIntent}, ${session.amount_total}, ${session.currency}
      FROM user_profiles p WHERE p.user_id = ${userId}
      ON CONFLICT (stripe_session_id) DO NOTHING
      RETURNING user_id
    )
    UPDATE user_profiles
    SET trip_pass_until = GREATEST(COALESCE(trip_pass_until, NOW()), NOW()) + INTERVAL '90 days',
        updated_at = NOW()
    FROM new_pass
    WHERE user_profiles.user_id = new_pass.user_id
    RETURNING trip_pass_until
  `
  if (granted.length > 0) return 'granted'

  const known = await db`SELECT 1 AS found FROM trip_passes WHERE stripe_session_id = ${session.id}`
  if (known.length > 0) return 'already-granted'
  throw new Error(`Trip Pass paid but no profile found (checkout ${session.id})`)
}
