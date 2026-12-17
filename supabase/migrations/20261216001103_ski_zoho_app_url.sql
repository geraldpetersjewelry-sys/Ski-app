/*
# Store app URL for Zoho OAuth redirect

1. Modified Table: `zoho_connections`
   - Adds `app_url` (text): the address of the Ski app the user connected
     from, so after signing in at Zoho the browser is sent back to the right
     place. Only edge functions write it via service_role.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'zoho_connections' AND column_name = 'app_url'
  ) THEN
    ALTER TABLE zoho_connections ADD COLUMN app_url text;
  END IF;
END $$;