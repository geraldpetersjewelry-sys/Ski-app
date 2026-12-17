/*
# Admin audit log + username login lookup

1. New Table: `admin_events`
   - Audit trail for the Admin Console: one row per new account creation.
   - `event_type` (text) - e.g. 'signup'.
   - `user_id`, `username`, `email` - who joined (passwords are never stored;
     Supabase already keeps passwords as irreversible hashes).
2. New Function: `get_login_email(p_username text)`
   - SECURITY DEFINER: resolves a username to the login email so the sign-in
     form can accept "email or username". Returns only the email (needed for
     password sign-in); exposed to anon because it runs pre-auth.
3. Security
   - RLS on `admin_events`; SELECT only for founder/admin (checked through
     profiles), writes happen via trigger with service role.
   - Trigger `log_new_profile` fires when a profile row is created (i.e. a new
     member signs up) and records the event.
*/

CREATE TABLE IF NOT EXISTS admin_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_type text NOT NULL DEFAULT 'signup',
  user_id uuid,
  username text,
  email text
);

ALTER TABLE admin_events ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admin_events TO authenticated;
GRANT SELECT, INSERT ON admin_events TO service_role;

DROP POLICY IF EXISTS "admins_read_admin_events" ON admin_events;
CREATE POLICY "admins_read_admin_events" ON admin_events
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role IN ('founder', 'admin')
      AND (profiles.suspended IS NOT TRUE)
  )
);

CREATE OR REPLACE FUNCTION log_new_profile() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO admin_events (event_type, user_id, username, email)
  VALUES ('signup', NEW.id, NEW.username, NEW.email);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS log_new_profile_trigger ON profiles;
CREATE TRIGGER log_new_profile_trigger
AFTER INSERT ON profiles
FOR EACH ROW EXECUTE FUNCTION log_new_profile();

CREATE OR REPLACE FUNCTION get_login_email(p_username text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM profiles
  WHERE lower(username) = lower(trim(p_username))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION get_login_email(text) TO anon, authenticated;