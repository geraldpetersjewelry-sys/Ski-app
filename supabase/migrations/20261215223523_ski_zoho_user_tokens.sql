/*
# Ski: per-user Zoho webhook tokens

1. Modified Tables
- `profiles`: adds nullable `webhook_token` (unique, 32-char hex). Each user
  can have their own webhook secret so Zoho submissions are attributed to
  their inbox. NULL means no personal token yet.

2. New Functions
- `ensure_webhook_token()`: SECURITY DEFINER RPC that lazily generates the
  caller's token on first read and returns it. Only callable by the owner
  (authenticated); the service_role edge function matches the token to a
  user without exposing tokens to other users.
- `gen_random_bytes` lives in the `extensions` schema on this project, so
  the function sets an inclusive search_path.

3. Security
- RLS unchanged: tokens are readable by the owning user only through the
  RPC; the edge function reads profiles with service_role.
- EXECUTE on ensure_webhook_token granted to authenticated, revoked from
  PUBLIC and anon.
*/
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS webhook_token text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_webhook_token
ON profiles (webhook_token) WHERE webhook_token IS NOT NULL;

CREATE OR REPLACE FUNCTION ensure_webhook_token()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  token text;
BEGIN
  SELECT webhook_token INTO token FROM profiles WHERE id = auth.uid();
  IF token IS NULL THEN
    token := encode(gen_random_bytes(16), 'hex');
    UPDATE profiles SET webhook_token = token WHERE id = auth.uid();
  END IF;
  RETURN token;
END;
$$;

GRANT EXECUTE ON FUNCTION ensure_webhook_token() TO authenticated;
REVOKE EXECUTE ON FUNCTION ensure_webhook_token() FROM PUBLIC, anon;