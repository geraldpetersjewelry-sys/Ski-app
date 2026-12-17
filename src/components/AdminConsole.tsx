import { useEffect, useState } from "react";
import { Search, ShieldCheck, ShieldOff, Loader2, Sparkles, Check, UserPlus, Globe } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Card, SkiButton, Field, inputClass, inputStyle, EmptyHint, Tag } from "./ui";

interface DirectoryUser {
  id: string;
  username: string;
  email: string;
  role: string;
  suspended: boolean;
  created_at: string;
}

interface AuditEvent {
  id: string;
  created_at: string;
  event_type: string;
  username: string | null;
  email: string | null;
}

const ROLE_COLORS: Record<string, string> = {
  founder: "#B8860B",
  admin: "#2B6CB0",
  member: "#1E7D46",
};

export default function AdminConsole({ myId }: { myId: string }) {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [quickLinks, setQuickLinks] = useState("");
  const [featuredPrompts, setFeaturedPrompts] = useState("");
  const [savedSettings, setSavedSettings] = useState(false);
  const [sharedKey, setSharedKey] = useState("");
  const [savedAiKey, setSavedAiKey] = useState(false);
  const [events, setEvents] = useState<AuditEvent[]>([]);

  async function loadUsers() {
    const { data, error: queryError } = await supabase
      .from("profile_directory")
      .select("id, username, email, role, suspended, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (queryError) {
      setError("Only the Founder and Admins can open this console.");
    } else if (data) {
      setUsers(data);
      setError("");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadUsers();
    supabase
      .from("admin_events")
      .select("id, created_at, event_type, username, email")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setEvents(data);
      });
    supabase
      .from("app_settings")
        .select("quick_links, featured_prompts, shared_ai_key")
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setQuickLinks(JSON.stringify(data.quick_links ?? [], null, 2));
          setFeaturedPrompts(JSON.stringify(data.featured_prompts ?? [], null, 2));
          setSharedKey((data.shared_ai_key as string | null) ?? "");
        }
      });
  }, []);

  async function changeRole(userId: string, role: string) {
    setBusy(userId);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_set_role", {
      target_user: userId,
      new_role: role,
    });
    if (rpcError) setError(rpcError.message);
    else await loadUsers();
    setBusy(null);
  }

  async function setSuspended(userId: string, suspended: boolean) {
    setBusy(userId);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_set_suspended", {
      target_user: userId,
      new_suspended: suspended,
    });
    if (rpcError) setError(rpcError.message);
    else await loadUsers();
    setBusy(null);
  }

  async function saveAppSettings() {
    setError("");
    try {
      const links = JSON.parse(quickLinks || "[]");
      const prompts = JSON.parse(featuredPrompts || "[]");
      const { error: rpcError } = await supabase.rpc("admin_set_app_settings", {
        new_links: links,
        new_prompts: prompts,
      });
      if (rpcError) throw rpcError;
      setSavedSettings(true);
      setTimeout(() => setSavedSettings(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings (check JSON)");
    }
  }

  async function saveSecrets() {
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_set_app_secrets", {
      p_shared_ai_key: sharedKey.trim() ? sharedKey.trim() : "",
    });
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setSavedAiKey(true);
    setTimeout(() => setSavedAiKey(false), 2000);
  }

  const filtered = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck size={20} style={{ color: "var(--ski-accent)" }} />
          <h2 className="text-lg font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            Founder & Admin Console
          </h2>
        </div>
        <p className="text-xs" style={{ color: "var(--ski-subtext)" }}>
          {users.length} registered user{users.length === 1 ? "" : "s"} across all devices. The founder role is permanent
          and cannot be demoted or suspended.
        </p>
      </Card>

      {error && (
        <p className="rounded-xl px-3 py-2 text-xs font-semibold" style={{ color: "#C0392B", backgroundColor: "rgba(192,57,43,0.08)" }}>
          {error}
        </p>
      )}

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ski-subtext)" }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users by name or email..."
          className={`${inputClass} pl-9`}
          style={inputStyle()}
        />
      </div>

      {loading ? (
        <EmptyHint>Loading users...</EmptyHint>
      ) : filtered.length === 0 ? (
        <EmptyHint>No users found.</EmptyHint>
      ) : (
        filtered.map((u) => (
          <Card key={u.id}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold" style={{ color: "var(--ski-text)" }}>
                  {u.username}
                  {u.id === myId && <span className="ml-1.5 text-[11px]" style={{ color: "var(--ski-accent)" }}>(you)</span>}
                </p>
                <p className="truncate text-[11px]" style={{ color: "var(--ski-subtext)" }}>{u.email}</p>
                <div className="mt-1 flex gap-1.5">
                  <Tag color={ROLE_COLORS[u.role]}>{u.role}</Tag>
                  {u.suspended && <Tag color="#C0392B">Suspended</Tag>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {busy === u.id ? (
                  <Loader2 size={16} className="animate-spin" style={{ color: "var(--ski-accent)" }} />
                ) : (
                  <>
                    {u.role !== "founder" && u.role !== "admin" && (
                      <SkiButton variant="ghost" onClick={() => changeRole(u.id, "admin")}>Make Admin</SkiButton>
                    )}
                    {u.role === "admin" && (
                      <SkiButton variant="ghost" onClick={() => changeRole(u.id, "member")}>Demote</SkiButton>
                    )}
                    {u.role !== "founder" &&
                      (u.suspended ? (
                        <SkiButton onClick={() => setSuspended(u.id, false)}>Restore</SkiButton>
                      ) : (
                        <SkiButton variant="ghost" onClick={() => setSuspended(u.id, true)}>
                          <ShieldOff size={14} /> Suspend
                        </SkiButton>
                      ))}
                  </>
                )}
              </div>
            </div>
          </Card>
        ))
      )}

      <Card>
        <div className="mb-3 flex items-center gap-2">
          <UserPlus size={16} style={{ color: "var(--ski-accent)" }} />
          <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>Account activity log</h3>
        </div>
        {events.length === 0 ? (
          <EmptyHint>No activity yet. New sign-ups appear here automatically.</EmptyHint>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr style={{ color: "var(--ski-subtext)" }}>
                  <th className="py-1.5 pr-3 font-semibold">When</th>
                  <th className="py-1.5 pr-3 font-semibold">Event</th>
                  <th className="py-1.5 pr-3 font-semibold">Username</th>
                  <th className="py-1.5 font-semibold">Email</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id} className="border-t" style={{ borderColor: "var(--ski-border)", color: "var(--ski-text)" }}>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{new Date(ev.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="py-1.5 pr-3"><Tag color="#1E7D46">{ev.event_type}</Tag></td>
                    <td className="py-1.5 pr-3">{ev.username ?? "-"}</td>
                    <td className="py-1.5 truncate" style={{ color: "var(--ski-subtext)" }}>{ev.email ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          <Globe size={12} /> Passwords are never stored or shown - Supabase keeps them as irreversible hashes.
        </p>
      </Card>

      <Card>
        <div className="mb-2 flex items-center gap-2">
          <Sparkles size={16} style={{ color: "var(--ski-accent)" }} />
          <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>Shared AI key</h3>
        </div>
        <p className="mb-3 text-[11px] leading-relaxed" style={{ color: "var(--ski-subtext)" }}>
          Paste one AI key for the whole app so Ask Ski works for everyone. A free Gemini key from
          aistudio.google.com is recommended (it starts with "AIza"). Keys starting with "sk-" (OpenAI-style)
          also work. Members can still add a personal key in Profile Settings, which is used instead of this one.
        </p>
        <Field label="App-wide AI API key">
          <input
            type="password"
            value={sharedKey}
            onChange={(e) => setSharedKey(e.target.value)}
            placeholder="AIza... or sk-..."
            className={inputClass}
            style={inputStyle()}
          />
        </Field>
        <SkiButton onClick={saveSecrets} className="mt-3 w-full">
          {savedAiKey ? <Check size={16} /> : <ShieldCheck size={16} />}
          {savedAiKey ? "Saved" : "Save AI key"}
        </SkiButton>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-bold" style={{ color: "var(--ski-text)" }}>Default quick-launch links & featured prompts</h3>
        <p className="mb-3 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          JSON arrays shown to every member. Example: [{"{}"}"name":"Gemini","url":"https://gemini.google.com/"{"}"}]
        </p>
        <textarea
          value={quickLinks}
          onChange={(e) => setQuickLinks(e.target.value)}
          rows={4}
          placeholder='[{"name":"Gemini","url":"https://gemini.google.com/","icon":"gemini"}]'
          className={`${inputClass} mb-3 font-mono text-[11px]`}
          style={{ ...inputStyle(), resize: "vertical" }}
        />
        <textarea
          value={featuredPrompts}
          onChange={(e) => setFeaturedPrompts(e.target.value)}
          rows={4}
          placeholder='["Plan my day","Summarize my notes"]'
          className={`${inputClass} mb-3 font-mono text-[11px]`}
          style={{ ...inputStyle(), resize: "vertical" }}
        />
        <SkiButton onClick={saveAppSettings} className="w-full">
          {savedSettings ? "Saved" : "Save app settings"}
        </SkiButton>
      </Card>
    </div>
  );
}
