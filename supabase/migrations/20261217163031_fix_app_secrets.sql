/*
Fix app secret updates so blank values in the Admin Console clear the
corresponding saved secret instead of leaving the previous value in place.
*/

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

  UPDATE app_settings
  SET shared_ai_key = nullif(trim(p_shared_ai_key), '')
  WHERE p_shared_ai_key IS NOT NULL;

  UPDATE app_settings
  SET zoho_client_id = nullif(trim(p_zoho_client_id), '')
  WHERE p_zoho_client_id IS NOT NULL;

  UPDATE app_settings
  SET zoho_client_secret = nullif(trim(p_zoho_client_secret), '')
  WHERE p_zoho_client_secret IS NOT NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_set_app_secrets(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_set_app_secrets(text, text, text) TO authenticated;
