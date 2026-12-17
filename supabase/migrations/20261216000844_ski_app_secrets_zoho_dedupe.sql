/*
# App secrets storage + Zoho sync dedupe

1. Modified Table: `app_settings`
   - Adds `zoho_client_id` (text) and `zoho_client_secret` (text): the Zoho API
     app credentials the founder pastes once, so every user can connect their
     own Zoho account through OAuth without sharing tokens.
2. Modified Table: `zoho_submissions`
   - Adds `external_id` (text): the record id from Zoho, so re-syncing the same
     form responses does not create duplicates.
   - Unique partial index on (user_id, external_id) where external_id is not
     null, enabling safe upserts during sync.
3. Security
   - `zoho_client_secret` is NOT readable by ordinary users: only the new
     SECURITY DEFINER RPC `admin_set_app_secrets` (admin/founder only) writes
     these columns, and edge functions read them with service_role.
   - `authenticated` may read `zoho_client_id` (safe, non-secret) to show
     whether a Zoho app is configured.
   - RPC checks the caller's profile role is founder or admin and not suspended,
     and has a fixed search_path.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'app_settings' AND column_name = 'zoho_client_id'
  ) THEN
    ALTER TABLE app_settings ADD COLUMN zoho_client_id text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'app_settings' AND column_name = 'zoho_client_secret'
  ) THEN
    ALTER TABLE app_settings ADD COLUMN zoho_client_secret text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'zoho_submissions' AND column_name = 'external_id'
  ) THEN
    ALTER TABLE zoho_submissions ADD COLUMN external_id text;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS zoho_submissions_user_external_key
ON zoho_submissions (user_id, external_id)
WHERE external_id IS NOT NULL;

GRANT SELECT (id, zoho_client_id) ON app_settings TO authenticated;

CREATE OR REPLACE FUNCTION admin_set_app_secrets(
  p_shared_ai_key text,
  p_zoho_client_id text,
  p_zoho_client_secret text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role IN ('founder', 'admin')
      AND (suspended IS NOT TRUE)
  ) THEN
    RAISE EXCEPTION 'Only the Founder or an Admin can change app secrets';
  END IF;

  IF p_shared_ai_key IS NOT NULL THEN
    UPDATE app_settings SET shared_ai_key = nullif(trim(p_shared_ai_key), '');
  END IF;
  IF p_zoho_client_id IS NOT NULL THEN
    UPDATE app_settings SET zoho_client_id = nullif(trim(p_zoho_client_id), '');
  END IF;
  IF p_zoho_client_secret IS NOT NULL THEN
    UPDATE app_settings SET zoho_client_secret = nullif(trim(p_zoho_client_secret), '');
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_set_app_secrets(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_set_app_secrets(text, text, text) TO authenticated;