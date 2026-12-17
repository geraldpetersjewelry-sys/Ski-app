/*
Remove Zoho integration data and credentials. Keep shared AI key management
available to admins.
*/

DROP FUNCTION IF EXISTS public.admin_set_app_secrets(text, text, text);

DROP TABLE IF EXISTS public.zoho_connections CASCADE;
DROP TABLE IF EXISTS public.zoho_submissions CASCADE;

ALTER TABLE public.app_settings
  DROP COLUMN IF EXISTS zoho_client_id,
  DROP COLUMN IF EXISTS zoho_client_secret;

CREATE OR REPLACE FUNCTION public.admin_set_app_secrets(p_shared_ai_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role IN ('founder', 'admin')
      AND suspended IS NOT TRUE
  ) THEN
    RAISE EXCEPTION 'Only the Founder or an Admin can change app secrets';
  END IF;

  UPDATE app_settings
  SET shared_ai_key = nullif(trim(p_shared_ai_key), '');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_app_secrets(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_app_secrets(text) TO authenticated;
