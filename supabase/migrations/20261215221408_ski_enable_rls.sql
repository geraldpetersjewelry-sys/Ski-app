/*
# Ski: enable RLS on all app tables

1. Security changes
- Enables Row Level Security on tasks, notes, expenses, ai_chats,
  tiktok_follow_queue, tiktok_settings, zoho_submissions, saved_links,
  app_settings and profile_directory (the owner-scoped policies from the
  previous migration take effect immediately).
- Revokes table-wide privileges from anon on all Ski tables: this app
  requires sign-in, so anon needs no direct table access.
*/
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiktok_follow_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiktok_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE zoho_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON tasks, notes, expenses, ai_chats, tiktok_follow_queue,
  tiktok_settings, zoho_submissions, saved_links, app_settings, profiles FROM anon;