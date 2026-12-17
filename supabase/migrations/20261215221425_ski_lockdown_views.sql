/*
# Ski: lock down profile_directory and app_settings

1. Security changes
- Revokes write privileges on the profile_directory view from anon and
  authenticated (it is read-only for the admin console; writes go to the
  profiles table).
- Adds a read-only SELECT policy on app_settings for authenticated users
  so every client can read the admin-managed quick links and featured
  prompts. Writes only happen through the admin_set_app_settings RPC.
*/
REVOKE INSERT, UPDATE, DELETE ON profile_directory FROM anon, authenticated;

DROP POLICY IF EXISTS "authenticated can read app settings" ON app_settings;
CREATE POLICY "authenticated can read app settings"
ON app_settings FOR SELECT
TO authenticated
USING (true);