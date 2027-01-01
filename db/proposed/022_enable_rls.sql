-- NEEDS MARC. Proposed by T-1173, not applied.
-- Row security with no policies = no access for any role except the table owner and
-- BYPASSRLS roles. The app and scripts connect as neondb_owner, so nothing changes today.
-- It protects the tables if the Neon Data API or a new role is ever switched on.
BEGIN;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

COMMIT;

-- Rollback:
-- DO $$ DECLARE t record; BEGIN
--   FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
--     EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
--   END LOOP; END $$;
