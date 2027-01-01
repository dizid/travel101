-- NEEDS MARC. Proposed by T-1173, not applied. Deletes data from then on.
-- Today DELETE /api/user removes only user_profiles (and ai_usage by cascade);
-- trips, AI chats, alerts and saved matches stay behind.
-- A trigger is used instead of foreign keys so that no insert can start failing.
-- Kept on purpose: onward_bookings (payment records). scam_reports are kept, reporter removed.
-- Not covered: the login itself (neon_auth), which Neon Auth manages.
BEGIN;

CREATE OR REPLACE FUNCTION public.delete_user_data() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM public.itineraries      WHERE user_id = OLD.user_id;  -- days and activities cascade
  DELETE FROM public.ai_conversations WHERE user_id = OLD.user_id;
  DELETE FROM public.user_alerts      WHERE user_id = OLD.user_id;
  DELETE FROM public.saved_matches    WHERE user_id = OLD.user_id;
  UPDATE public.scam_reports SET user_id = NULL WHERE user_id = OLD.user_id;
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS user_profiles_delete_data ON public.user_profiles;
CREATE TRIGGER user_profiles_delete_data AFTER DELETE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.delete_user_data();

COMMIT;

-- Rollback (deleted rows only come back from a backup):
-- DROP TRIGGER user_profiles_delete_data ON public.user_profiles;
-- DROP FUNCTION public.delete_user_data();
