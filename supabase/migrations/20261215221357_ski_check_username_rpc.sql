/*
# Ski: check_username_unique RPC

1. New Functions
- `check_username_unique(candidate text)` returns boolean: true if the
  candidate username is free (case-insensitive), excluding the caller's own
  current username. Used by the profile editor to validate a new username
  before saving.

2. Security
- SECURITY DEFINER so it can read profiles during uniqueness check.
- EXECUTE granted to authenticated only; revoked from PUBLIC and anon.
*/
CREATE OR REPLACE FUNCTION check_username_unique(candidate text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE lower(username) = lower(trim(candidate))
      AND id <> auth.uid()
  );
$$;

GRANT EXECUTE ON FUNCTION check_username_unique(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION check_username_unique(text) FROM PUBLIC, anon;