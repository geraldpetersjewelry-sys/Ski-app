import { useRef, useState } from "react";
import { X, Check, ShieldOff, MapPin, Camera, ChevronDown, ChevronRight, KeyRound } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { THEMES, getTheme } from "../lib/themes";
import { SkiButton, Field, inputClass, inputStyle } from "./ui";
import { PasswordInput, ErrorText } from "./PasswordInput";
import ThemeIconPicker from "./ThemeIconPicker";

export default function ProfileSettings({ onClose }: { onClose: () => void }) {
  const { profile: profileRaw, user: userRaw, refreshProfile } = useAuth();
  const profile = profileRaw;
  const user = userRaw;
  const [username, setUsername] = useState(profileRaw?.username ?? "");
  const [email, setEmail] = useState(profileRaw?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [aiKey, setAiKey] = useState(profileRaw?.ai_api_key ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [unfiltered, setUnfiltered] = useState(window.localStorage.getItem("ski_unfiltered") === "1");
  const [location, setLocation] = useState(window.localStorage.getItem("ski_location") ?? "");
  const [avatar, setAvatar] = useState(profileRaw?.avatar_url ?? "");
  const [showPassword, setShowPassword] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  if (!profile || !user) return null;
  const theme = getTheme(profile.theme);

  async function saveProfile() {
    if (!profile || !user) return;
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const trimmed = username.trim();
      if (!trimmed) throw new Error("Username cannot be empty");
      if (trimmed !== profile.username) {
        const { data: isFree, error: checkError } = await supabase.rpc("check_username_unique", {
          candidate: trimmed,
        });
        if (checkError) throw checkError;
        if (!isFree) throw new Error("That username is already taken");
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          username: trimmed,
          email: email.trim(),
          ai_api_key: aiKey.trim() || null,
          avatar_url: avatar || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      if (updateError) throw updateError;

      if (email.trim() !== user.email) {
        const { error: emailError } = await supabase.auth.updateUser({ email: email.trim() });
        if (emailError) throw emailError;
      }

      if (newPassword) {
        if (newPassword.length < 6) throw new Error("New password must be at least 6 characters");
        const { error: verifyError } = await supabase.auth.signInWithPassword({
          email: user.email ?? "",
          password: currentPassword,
        });
        if (verifyError) throw new Error("Current password is incorrect");
        const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
        if (pwError) throw pwError;
        setCurrentPassword("");
        setNewPassword("");
      }

      await refreshProfile();
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  async function saveAppearance(themeId: string, iconPreset: string, customIcon: string | null) {
    if (!user) return;
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        theme: themeId,
        web_icon: iconPreset,
        custom_icon: customIcon,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    if (!updateError) await refreshProfile();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}>
      <div
        className="ski-sheet max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl p-5 sm:m-6 sm:max-w-lg sm:rounded-3xl"
        style={{
          backgroundColor: "var(--ski-card)",
          paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            Profile & Settings
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-2"
            style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {avatar ? (
                <img
                  src={avatar}
                  alt="Profile"
                  className="h-14 w-14 rounded-full object-cover"
                  style={{ border: "2px solid var(--ski-accent)" }}
                />
              ) : (
                <span
                  className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold"
                  style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-accent)", fontFamily: "Georgia, serif" }}
                >
                  {profile.username.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div>
                <p className="text-sm font-bold" style={{ color: "var(--ski-text)" }}>Profile picture</p>
                <div className="mt-1 flex gap-2">
                  <SkiButton variant="ghost" onClick={() => avatarInputRef.current?.click()}>
                    <Camera size={14} /> Choose photo
                  </SkiButton>
                  {avatar && (
                    <SkiButton variant="ghost" onClick={() => setAvatar("")}>
                      Remove
                    </SkiButton>
                  )}
                </div>
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setAvatar(reader.result as string);
                  reader.readAsDataURL(file);
                  e.target.value = "";
                }}
              />
            </div>
            <Field label="Username">
              <input value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} style={inputStyle()} />
            </Field>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} style={inputStyle()} />
            </Field>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5"
              style={{ backgroundColor: "var(--ski-bg)" }}
            >
              <span className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--ski-text)" }}>
                <KeyRound size={15} style={{ color: "var(--ski-accent)" }} /> Change password
              </span>
              {showPassword ? <ChevronDown size={16} style={{ color: "var(--ski-subtext)" }} /> : <ChevronRight size={16} style={{ color: "var(--ski-subtext)" }} />}
            </button>
            {showPassword && (
              <div className="rounded-xl p-3" style={{ backgroundColor: "var(--ski-bg)" }}>
                <div className="space-y-2">
                <PasswordInput
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <PasswordInput
                  placeholder="New password (min 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
                </div>
              </div>
            )}
            <Field label="Personal AI API key (optional, overrides Ski's shared key)">
              <input
                type="password"
                value={aiKey ?? ""}
                onChange={(e) => setAiKey(e.target.value)}
                placeholder="Gemini or OpenAI key"
                className={inputClass}
                style={inputStyle()}
              />
            </Field>
          </div>

          <div className="border-t pt-4" style={{ borderColor: "var(--ski-border)", marginTop: "1.25rem" }}>
            <div className="mb-3 flex items-start gap-2">
              <ShieldOff size={16} className="mt-0.5" style={{ color: "var(--ski-accent)" }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>18+ uncensored mode</p>
                <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "var(--ski-subtext)" }}>
                  Ski answers mature questions directly with no word filters or lectures. Legal adult topics only —
                  nothing illegal or dangerous. By toggling on you confirm you are 18 or older.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={unfiltered}
                onClick={() => {
                  const next = !unfiltered;
                  setUnfiltered(next);
                  window.localStorage.setItem("ski_unfiltered", next ? "1" : "0");
                }}
                className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                style={{ backgroundColor: unfiltered ? "var(--ski-accent)" : "var(--ski-border)" }}
              >
                <span
                  className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
                  style={{ left: unfiltered ? "1.375rem" : "0.125rem" }}
                />
              </button>
            </div>
            <div className="mt-4">
              <Field label="Location for local answers (optional)">
                <div className="flex items-center gap-2">
                  <MapPin size={16} style={{ color: "var(--ski-subtext)" }} />
                  <input
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      window.localStorage.setItem("ski_location", e.target.value);
                    }}
                    placeholder="City, area or country"
                    className={inputClass}
                    style={inputStyle()}
                  />
                </div>
              </Field>
              <p className="mt-1 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
                Used by Ski AI for local results, weather, prices and "near me" questions. Stored only on this device.
              </p>
            </div>
          </div>

          <div className="border-t pt-4" style={{ borderColor: "var(--ski-border)" }}>
            <ThemeIconPicker
              theme={theme}
              iconPreset={profile.web_icon}
              customIcon={profile.custom_icon}
              letter={profile.username.slice(0, 1).toUpperCase()}
              onThemeChange={(id) => saveAppearance(id, profile.web_icon, profile.custom_icon)}
              onIconChange={(preset, custom) => saveAppearance(profile.theme, preset, custom)}
            />
          </div>

          <ErrorText>{error}</ErrorText>
          {message && (
            <p className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold" style={{ color: "#1E7D46", backgroundColor: "rgba(30,125,70,0.08)" }}>
              <Check size={14} /> {message}
            </p>
          )}

          <SkiButton onClick={saveProfile} disabled={saving} className="w-full">
            {saving ? "Saving..." : "Save changes"}
          </SkiButton>
        </div>
      </div>
    </div>
  );
}
