-- Thailand Trip Pass: one payment gives 90 days of Pro, no subscription (T-1230 / T-1540)
-- Additive only: nothing is changed or deleted, and the code that was live before it keeps
-- working. Run it BEFORE deploying the Trip Pass code (that code reads the new column).
-- Safe to run twice.

-- is_pro stays what it was: "has a running monthly subscription". A pass has its own end
-- date, so it ends by itself and can never switch a monthly member off (or the reverse).
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS trip_pass_until TIMESTAMPTZ;

COMMENT ON COLUMN user_profiles.trip_pass_until IS 'Pro access from a one-off Trip Pass until this moment. Pro = is_pro OR trip_pass_until > NOW(), see netlify/functions/lib/pro-access.mts';

-- One row per paid checkout. Stripe may deliver the same event more than once: the primary
-- key makes sure a payment adds its 90 days only once. No foreign key on purpose, so the
-- record of a payment stays when a profile is deleted.
CREATE TABLE IF NOT EXISTS trip_passes (
  stripe_session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stripe_payment_intent_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_passes_user_id ON trip_passes(user_id);
