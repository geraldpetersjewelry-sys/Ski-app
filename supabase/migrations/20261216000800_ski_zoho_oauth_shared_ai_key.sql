/*
# Zoho OAuth connections + shared AI key

1. New Table: `zoho_connections`
   - Stores per-user Zoho OAuth tokens so Ski can read the user's Zoho Forms
     directly (no webhook needed).
   - `user_id` (uuid, unique, not null) — owner; one connection per user.
   - `access_token` (text) — Zoho OAuth access token.
   - `refresh_token` (text) — long-lived token used to get new access tokens.
   - `token_expiry` (timestamptz) — when the access token expires.
   - `dc` (text, default 'com') — Zoho data-center domain (com/eu/in/...).
   - `connected_email` (text) — Zoho account email shown in the UI.
   - `created_at` / `updated_at` (timestamptz).
2. Modified Table: `app_settings`
   - Adds `shared_ai_key` (text) — an app-wide AI API key the founder sets in
     the Admin Console; used when a user has no personal key.
3. Security
   - RLS enabled on `zoho_connections`; owner-scoped SELECT/INSERT/UPDATE/DELETE
     policies for authenticated users (tokens are secret — only the owner, and
     the server via service_role, may touch them).
   - `authenticated` gets SELECT/INSERT/UPDATE/DELETE on `zoho_connections`
     and SELECT/UPDATE on `app_settings.shared_ai_key` (admin RPC guards writes).
   - `service_role` granted access for edge functions.
   - No anon access anywhere.
*/

CREATE TABLE IF NOT EXISTS zoho_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token text,
  refresh_token text,
  token_expiry timestamptz,
  dc text NOT NULL DEFAULT 'com',
  connected_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE zoho_connections ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON zoho_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON zoho_connections TO service_role;

DROP POLICY IF EXISTS "select_own_zoho_connection" ON zoho_connections;
CREATE POLICY "select_own_zoho_connection" ON zoho_connections
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_zoho_connection" ON zoho_connections;
CREATE POLICY "insert_own_zoho_connection" ON zoho_connections
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_zoho_connection" ON zoho_connections;
CREATE POLICY "update_own_zoho_connection" ON zoho_connections
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_zoho_connection" ON zoho_connections;
CREATE POLICY "delete_own_zoho_connection" ON zoho_connections
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'app_settings' AND column_name = 'shared_ai_key'
  ) THEN
    ALTER TABLE app_settings ADD COLUMN shared_ai_key text;
  END IF;
END $$;

GRANT SELECT (id, shared_ai_key) ON app_settings TO authenticated;
GRANT UPDATE (shared_ai_key) ON app_settings TO authenticated;

GRANT SELECT, UPDATE ON app_settings TO service_role;