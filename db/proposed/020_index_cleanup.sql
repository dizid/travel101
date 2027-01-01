-- NEEDS MARC. Proposed by T-1173, not applied.
-- Duplicate indexes: each one repeats a unique constraint or the start of a wider index.
-- Tables are tiny, so plain (locking) statements take milliseconds.
BEGIN;

DROP INDEX IF EXISTS public.idx_attractions_slug;            -- = attractions_slug_key
DROP INDEX IF EXISTS public.idx_guides_slug;                 -- = travel_guides_slug_key
DROP INDEX IF EXISTS public.idx_festivals_slug;              -- = thai_festivals_slug_key
DROP INDEX IF EXISTS public.idx_user_profiles_user_id;       -- = user_profiles_user_id_key
DROP INDEX IF EXISTS public.idx_users_clerk_id;              -- = users_clerk_id_key
DROP INDEX IF EXISTS public.idx_ai_usage_feature;            -- = ai_usage (user_id, feature_type, usage_date) unique
DROP INDEX IF EXISTS public.idx_saved_matches_user;          -- start of saved_matches (user_id, attraction_slug) unique
DROP INDEX IF EXISTS public.idx_heritage_events_attraction;  -- start of idx_heritage_events_order
DROP INDEX IF EXISTS public.idx_heritage_images_attraction;  -- start of idx_heritage_images_order
DROP INDEX IF EXISTS public.idx_onward_bookings_user;        -- start of idx_onward_bookings_user_month
DROP INDEX IF EXISTS public.idx_attractions_heritage;        -- covered by idx_attractions_place_type

-- The site-wide daily AI cap sums today's rows in both tables (netlify/functions/lib/usage.mts).
CREATE INDEX IF NOT EXISTS idx_ai_usage_date ON public.ai_usage (usage_date);
CREATE INDEX IF NOT EXISTS idx_ai_anon_usage_date ON public.ai_anon_usage (usage_date);

COMMIT;

-- Rollback:
-- CREATE INDEX idx_attractions_slug ON attractions (slug);
-- CREATE INDEX idx_guides_slug ON travel_guides (slug);
-- CREATE INDEX idx_festivals_slug ON thai_festivals (slug);
-- CREATE INDEX idx_user_profiles_user_id ON user_profiles (user_id);
-- CREATE INDEX idx_users_clerk_id ON users (clerk_id);
-- CREATE INDEX idx_ai_usage_feature ON ai_usage (user_id, feature_type, usage_date);
-- CREATE INDEX idx_saved_matches_user ON saved_matches (user_id);
-- CREATE INDEX idx_heritage_events_attraction ON heritage_events (attraction_id);
-- CREATE INDEX idx_heritage_images_attraction ON heritage_images (attraction_id);
-- CREATE INDEX idx_onward_bookings_user ON onward_bookings (user_id);
-- CREATE INDEX idx_attractions_heritage ON attractions (place_type) WHERE place_type = 'heritage';
-- DROP INDEX idx_ai_usage_date, idx_ai_anon_usage_date;
