-- NEEDS MARC. Proposed by T-1173, not applied.
-- A role for the live Netlify functions: read/write rows only, no schema changes and
-- no access to the neon_auth schema (password hashes, sessions).
--
-- Before switching the functions to this role:
--   1. Remove the CREATE TABLE IF NOT EXISTS in netlify/functions/newsletter.mts.
--      Postgres refuses it without CREATE on the schema, even when the table exists,
--      so newsletter sign-up would break.
--   2. Set a password by hand (never in git):  ALTER ROLE happyroam_app LOGIN PASSWORD '...';
--   3. Change DATABASE_URL in Netlify only, and redeploy. Keep the owner URL for
--      migrations, scripts and the GitHub build.
BEGIN;

CREATE ROLE happyroam_app NOLOGIN;
GRANT USAGE ON SCHEMA public TO happyroam_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO happyroam_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO happyroam_app;

-- Needed because 022 turns row security on. Which user sees which row is still decided
-- by the functions (WHERE user_id = <verified token subject>).
-- A table added later needs its own ENABLE ROW LEVEL SECURITY and policy.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('CREATE POLICY app_all ON public.%I FOR ALL TO happyroam_app USING (true) WITH CHECK (true)', t.tablename);
  END LOOP;
END $$;

COMMIT;

-- Rollback (first point DATABASE_URL back to the owner):
-- DO $$ DECLARE t record; BEGIN
--   FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
--     EXECUTE format('DROP POLICY IF EXISTS app_all ON public.%I', t.tablename);
--   END LOOP; END $$;
-- DROP OWNED BY happyroam_app;
-- DROP ROLE happyroam_app;
