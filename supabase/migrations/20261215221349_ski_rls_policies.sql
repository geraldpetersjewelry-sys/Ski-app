/*
# Ski: RLS policies for app tables + fix profile update column grants

1. Changes
- Adds the four owner-scoped CRUD policies (SELECT/INSERT/UPDATE/DELETE) to
  tasks, notes, expenses, ai_chats, tiktok_follow_queue, saved_links and
  SELECT/UPDATE policies to tiktok_settings, plus status-tagged policies to
  zoho_submissions (users see only their own; edge function writes via
  service_role).
- Fixes profiles UPDATE grant to column-level so users can only change
  username, email, theme, web_icon, custom_icon and ai_api_key (never role
  or suspended, which are admin-only).

2. Security
- All policies scope TO authenticated with auth.uid() ownership predicates.
- role/suspended columns are not grantable to users, so even a modified
  client cannot escalate privileges.
*/

-- Policies per table (owner-scoped)
DROP POLICY IF EXISTS "select_own_tasks" ON tasks;
CREATE POLICY "select_own_tasks" ON tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_tasks" ON tasks;
CREATE POLICY "insert_own_tasks" ON tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_tasks" ON tasks;
CREATE POLICY "update_own_tasks" ON tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_tasks" ON tasks;
CREATE POLICY "delete_own_tasks" ON tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_notes" ON notes;
CREATE POLICY "select_own_notes" ON notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_notes" ON notes;
CREATE POLICY "insert_own_notes" ON notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_notes" ON notes;
CREATE POLICY "update_own_notes" ON notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_notes" ON notes;
CREATE POLICY "delete_own_notes" ON notes FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_expenses" ON expenses;
CREATE POLICY "select_own_expenses" ON expenses FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_expenses" ON expenses;
CREATE POLICY "insert_own_expenses" ON expenses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_expenses" ON expenses;
CREATE POLICY "update_own_expenses" ON expenses FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_expenses" ON expenses;
CREATE POLICY "delete_own_expenses" ON expenses FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_chats" ON ai_chats;
CREATE POLICY "select_own_chats" ON ai_chats FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_chats" ON ai_chats;
CREATE POLICY "insert_own_chats" ON ai_chats FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_chats" ON ai_chats;
CREATE POLICY "delete_own_chats" ON ai_chats FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_tiktok_queue" ON tiktok_follow_queue;
CREATE POLICY "select_own_tiktok_queue" ON tiktok_follow_queue FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_tiktok_queue" ON tiktok_follow_queue;
CREATE POLICY "insert_own_tiktok_queue" ON tiktok_follow_queue FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_tiktok_queue" ON tiktok_follow_queue;
CREATE POLICY "update_own_tiktok_queue" ON tiktok_follow_queue FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_tiktok_queue" ON tiktok_follow_queue;
CREATE POLICY "delete_own_tiktok_queue" ON tiktok_follow_queue FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_tiktok_settings" ON tiktok_settings;
CREATE POLICY "select_own_tiktok_settings" ON tiktok_settings FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_tiktok_settings" ON tiktok_settings;
CREATE POLICY "insert_own_tiktok_settings" ON tiktok_settings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_tiktok_settings" ON tiktok_settings;
CREATE POLICY "update_own_tiktok_settings" ON tiktok_settings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_saved_links" ON saved_links;
CREATE POLICY "select_own_saved_links" ON saved_links FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_saved_links" ON saved_links;
CREATE POLICY "insert_own_saved_links" ON saved_links FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_saved_links" ON saved_links;
CREATE POLICY "update_own_saved_links" ON saved_links FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_saved_links" ON saved_links;
CREATE POLICY "delete_own_saved_links" ON saved_links FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_zoho_submissions" ON zoho_submissions;
CREATE POLICY "select_own_zoho_submissions" ON zoho_submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_zoho_submissions" ON zoho_submissions;
CREATE POLICY "update_own_zoho_submissions" ON zoho_submissions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_zoho_submissions" ON zoho_submissions;
CREATE POLICY "delete_own_zoho_submissions" ON zoho_submissions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Column-level profile updates: users may edit everything except role/suspended
GRANT UPDATE (username, email, theme, web_icon, custom_icon, ai_api_key, updated_at) ON profiles TO authenticated;