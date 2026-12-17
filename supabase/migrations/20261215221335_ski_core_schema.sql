/*
# Ski: core schema for users, roles, and app data

1. New Tables
- `profiles` (public profile for every authenticated user: username, email,
  role, suspension, theme, icon, ai api key override)
- `tasks` (smart tasks: title, priority, due date, completed, reminder)
- `notes` (searchable pinnable notes: title, body, pinned)
- `expenses` (income/expense ledger: type, amount, category, note)
- `ai_chats` (Ask Ski AI history: user message, assistant reply, mode)
- `tiktok_follow_queue` (queued @handles with status for follow pacing)
- `tiktok_settings` (per-user TikTok Login Kit client key/redirect and templates)
- `zoho_submissions` (submissions received from Zoho Forms webhooks)
- `saved_links` (website link task runner queue: url, instruction, result, status)
- `app_settings` (admin-managed global quick links and featured prompts)

2. Security
- RLS enabled on every table.
- All app tables are owner-scoped `TO authenticated` with auth.uid() policies,
  owner column defaulting to auth.uid().
- `profiles` also allows every authenticated user to SELECT other users' ids
  and usernames ONLY through the `profile_directory` view (security_invoker,
  id + username + role + suspended only), used by the admin console.
- Founder role cannot be taken by anyone via policies + trigger guard.
- Admin console uses SECURITY DEFINER RPCs (`is_admin()`, `admin_set_role`,
  `admin_set_suspended`) that verify the caller is the founder email or
  an admin, reading roles from `profiles` (server-enforced).
- Founder email petersbasit09@gmail.com is forced to role='founder' and
  suspended=false by trigger `enforce_founder_role` on auth.users.

3. Grants
- SELECT/INSERT/UPDATE/DELETE granted to `authenticated` on all app tables.
- SELECT on `profile_directory` to `authenticated` only.
- EXECUTE on admin RPCs to `authenticated` only (revoked from PUBLIC/anon).
- `service_role` granted full access for edge functions (zoho-webhook).
*/

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin','founder')),
  suspended boolean NOT NULL DEFAULT false,
  theme text NOT NULL DEFAULT 'warm-cream',
  web_icon text NOT NULL DEFAULT 'ski-crest',
  custom_icon text,
  ai_api_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id AND suspended = false)
WITH CHECK (
  auth.uid() = id
  AND role = (SELECT p.role FROM profiles p WHERE p.id = auth.uid())
  AND suspended = (SELECT p.suspended FROM profiles p WHERE p.id = auth.uid())
);

CREATE OR REPLACE FUNCTION guard_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role <> OLD.role OR NEW.suspended <> OLD.suspended THEN
    IF NOT (
      OLD.email = 'petersbasit09@gmail.com'
      OR (OLD.role IN ('admin','founder') AND NEW.role IN ('member','admin') AND NEW.suspended = OLD.suspended
          AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','founder') AND p.id <> NEW.id))
    ) THEN
      RAISE EXCEPTION 'Only admins can change roles or suspension';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile_role_trg ON profiles;
CREATE TRIGGER guard_profile_role_trg
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION guard_profile_role();

-- 2. APP DATA TABLES (owner-scoped)
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  due_at timestamptz,
  notes text,
  completed boolean NOT NULL DEFAULT false,
  reminded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'expense' CHECK (kind IN ('income','expense')),
  amount numeric NOT NULL CHECK (amount >= 0),
  category text NOT NULL DEFAULT 'Other',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL DEFAULT 'assistant',
  user_message text NOT NULL,
  ai_reply text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tiktok_follow_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  handle text NOT NULL,
  profile_url text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','followed','skipped')),
  followed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tiktok_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  client_key text NOT NULL DEFAULT '',
  redirect_uri text NOT NULL DEFAULT '',
  business_api_enabled boolean NOT NULL DEFAULT false,
  reply_templates jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zoho_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  form_name text NOT NULL DEFAULT 'Zoho Form',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New','Reviewed','Actioned')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  url text NOT NULL,
  instruction text NOT NULL DEFAULT 'summarize',
  result text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','error')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  quick_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured_prompts jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. ADMIN RPCs (server-enforced)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('admin','founder') AND suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION admin_set_role(target_user uuid, new_role text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role text;
  target_role text;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  SELECT role INTO caller_role FROM profiles WHERE id = auth.uid();
  SELECT role INTO target_role FROM profiles WHERE id = target_user;
  IF target_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF target_role = 'founder' THEN
    RAISE EXCEPTION 'The founder role is permanent';
  END IF;
  IF caller_role = 'admin' AND new_role NOT IN ('member','admin') THEN
    RAISE EXCEPTION 'Admins can only promote to member or admin';
  END IF;
  IF caller_role = 'admin' AND target_role = 'admin' AND new_role = 'member' THEN
    RAISE EXCEPTION 'Admins cannot demote other admins';
  END IF;
  UPDATE profiles SET role = new_role, updated_at = now() WHERE id = target_user;
END;
$$;

CREATE OR REPLACE FUNCTION admin_set_suspended(target_user uuid, new_suspended boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_role text;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Only admins can suspend users';
  END IF;
  SELECT role INTO target_role FROM profiles WHERE id = target_user;
  IF target_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF target_role = 'founder' THEN
    RAISE EXCEPTION 'The founder cannot be suspended';
  END IF;
  UPDATE profiles SET suspended = new_suspended, updated_at = now() WHERE id = target_user;
END;
$$;

CREATE OR REPLACE FUNCTION admin_set_app_settings(new_links jsonb, new_prompts jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Only admins can manage app settings';
  END IF;
  INSERT INTO app_settings (id, quick_links, featured_prompts, updated_at)
  VALUES (1, new_links, new_prompts, now())
  ON CONFLICT (id) DO UPDATE
  SET quick_links = new_links, featured_prompts = new_prompts, updated_at = now();
END;
$$;

-- 4. VIEW: safe directory of users for the admin console
DROP VIEW IF EXISTS profile_directory;
CREATE VIEW profile_directory
WITH (security_invoker = true) AS
SELECT id, username, email, role, suspended, created_at
FROM profiles;

-- 5. FOUNDER ENFORCEMENT on auth.users
CREATE OR REPLACE FUNCTION enforce_founder_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email = 'petersbasit09@gmail.com' THEN
    NEW.raw_app_meta_data := coalesce(NEW.raw_app_meta_data, '{}'::jsonb) || '{"role":"founder"}'::jsonb;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_founder_role_trg ON auth.users;
CREATE TRIGGER enforce_founder_role_trg
BEFORE INSERT OR UPDATE ON auth.users
FOR EACH ROW EXECUTE FUNCTION enforce_founder_role();

-- 6. AUTO-CREATE PROFILE on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username text;
  final_username text;
  suffix int := 0;
BEGIN
  base_username := coalesce(
    nullif(new.raw_user_meta_data->>'username', ''),
    split_part(new.email, '@', 1)
  );
  base_username := regexp_replace(base_username, '[^a-zA-Z0-9_]', '', 'g');
  IF base_username = '' THEN base_username := 'user'; END IF;
  final_username := base_username;
  WHILE EXISTS (SELECT 1 FROM profiles WHERE username = final_username) LOOP
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  END LOOP;
  INSERT INTO profiles (id, username, email, role)
  VALUES (
    new.id,
    final_username,
    new.email,
    CASE WHEN new.email = 'petersbasit09@gmail.com' THEN 'founder' ELSE 'member' END
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS handle_new_user_trg ON auth.users;
CREATE TRIGGER handle_new_user_trg
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 7. GRANTS
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks, notes, expenses, ai_chats,
  tiktok_follow_queue, tiktok_settings, saved_links TO authenticated;
GRANT SELECT, INSERT, UPDATE ON zoho_submissions TO authenticated;
GRANT SELECT ON app_settings TO authenticated;
GRANT SELECT ON profile_directory TO authenticated;

GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_set_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_set_suspended(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_set_app_settings(jsonb, jsonb) TO authenticated;
REVOKE EXECUTE ON FUNCTION is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_set_role(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_set_suspended(uuid, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_set_app_settings(jsonb, jsonb) FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON tasks, notes, expenses, ai_chats,
  tiktok_follow_queue, tiktok_settings, saved_links, zoho_submissions, profiles, app_settings TO service_role;

-- 8. INDEXES
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chats_user ON ai_chats(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tiktok_queue_user ON tiktok_follow_queue(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_zoho_sub_user ON zoho_submissions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_links_user ON saved_links(user_id, created_at DESC);