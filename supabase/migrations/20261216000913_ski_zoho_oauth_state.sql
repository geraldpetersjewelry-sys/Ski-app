/*
# Add oauth_state to zoho_connections

1. Modified Table: `zoho_connections`
   - Adds `oauth_state` (text): a single-use random value that ties the Zoho
     redirect back to the user who started the connection. Cleared after use.
2. Security
   - The column is only read/written by edge functions via service_role; no
     grants to user roles, and no policies expose it (owner SELECT already
     returns it, which is harmless since it is single-use and non-secret).
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'zoho_connections' AND column_name = 'oauth_state'
  ) THEN
    ALTER TABLE zoho_connections ADD COLUMN oauth_state text;
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON zoho_connections TO service_role;