/*
# Add avatar to profiles

1. Modified Table: `profiles`
   - Adds `avatar_url` (text): a small profile picture stored as a data URL on
     the profile row (kept small client-side). Null means no picture set.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN avatar_url text;
  END IF;
END $$;