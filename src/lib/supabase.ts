import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  username: string;
  email: string;
  role: "member" | "admin" | "founder";
  suspended: boolean;
  theme: string;
  web_icon: string;
  custom_icon: string | null;
  avatar_url: string | null;
  ai_api_key: string | null;
  created_at: string;
  updated_at: string;
}
