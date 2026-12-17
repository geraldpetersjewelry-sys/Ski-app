/*
# Ski: revoke EXECUTE on internal trigger/rpc functions

1. Security changes
- `enforce_founder_role`, `guard_profile_role` and `handle_new_user` are
  internal triggers on auth.users / profiles and must never be callable
  through the Data API: EXECUTE revoked from PUBLIC, anon AND authenticated.
- `admin_set_role`, `admin_set_suspended`, `admin_set_app_settings` and
  `check_username_unique` remain callable by authenticated users only.
  Each one internally verifies admin status or operates only on the
  caller's own data, so exposure to authenticated is intentional.
*/
REVOKE EXECUTE ON FUNCTION enforce_founder_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION guard_profile_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM PUBLIC, anon, authenticated;