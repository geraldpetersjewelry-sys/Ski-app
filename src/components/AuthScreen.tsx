import { useState } from "react";
import { supabase } from "../lib/supabase";
import { SkiButton, Field, Card, inputClass, inputStyle } from "./ui";
import { PasswordInput, ErrorText } from "./PasswordInput";
import SkiRobot from "./SkiRobot";

const SKI_WORDS = Array.from({ length: 60 }, (_, i) => (i % 2 === 0 ? "ski" : "Ski"));

type Screen = "signin" | "signup" | "forgot";

export default function AuthScreen() {
  const [screen, setScreen] = useState<Screen>("signin");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (screen === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (resetError) throw resetError;
        setInfo("Recovery email sent. Check your inbox and follow the link to set a new password.");
      } else if (screen === "signup") {
        if (!username.trim()) {
          setError("Please choose a username.");
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username: username.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setInfo("Account created. Check your email to confirm, then sign in.");
        }
      } else {
        // Sign in with email OR username: resolve usernames to their email first.
        let loginEmail = email.trim();
        if (loginEmail && !loginEmail.includes("@")) {
          const { data: resolved, error: lookupError } = await supabase.rpc("get_login_email", {
            p_username: loginEmail,
          });
          if (lookupError) throw new Error("Could not look up that username. Try your email instead.");
          if (!resolved) throw new Error("No account found with that username.");
          loginEmail = resolved;
        }
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = screen === "forgot" ? "Recover account" : screen === "signup" ? "Create your account" : "Welcome back";

  return (
    <div
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-8"
      style={{ backgroundColor: "var(--ski-bg)" }}
    >
      {/* Background: "ski" written all over it */}
      <div className="pointer-events-none absolute inset-0 select-none overflow-hidden" aria-hidden="true">
        {SKI_WORDS.map((word, i) => (
          <span
            key={i}
            className="absolute font-bold"
            style={{
              left: `${(i * 137) % 100}%`,
              top: `${(i * 53) % 100}%`,
              fontSize: `${14 + ((i * 7) % 26)}px`,
              color: "var(--ski-accent)",
              opacity: 0.07 + ((i * 3) % 10) / 60,
              transform: `rotate(${((i * 31) % 60) - 30}deg)`,
              fontFamily: "Georgia, serif",
            }}
          >
            {word}
          </span>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md ski-fade">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-1 flex justify-center">
            <SkiRobot size={130} />
          </div>
          <h1 className="text-3xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            Ski
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ski-subtext)" }}>
            Your everyday AI personal assistant
          </p>
        </div>

        <Card className="p-6 ski-fade">
          <h2 className="mb-4 text-lg font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            {title}
          </h2>

          <form onSubmit={submit} className="space-y-4">
            <Field label={screen === "forgot" ? "Your email" : screen === "signup" ? "Email" : "Email or username"}>
              <input
                type={screen === "signup" || screen === "forgot" ? "email" : "text"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={screen === "signin" ? "you@example.com or your username" : "you@example.com"}
                autoComplete={screen === "signup" ? "email" : "username"}
                className={inputClass}
                style={inputStyle()}
              />
            </Field>

            {screen === "signup" && (
              <Field label="Username">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. Ski101"
                  autoComplete="username"
                  className={inputClass}
                  style={inputStyle()}
                />
              </Field>
            )}

            {screen !== "forgot" && (
              <Field label="Password">
                <PasswordInput
                  required
                  minLength={screen === "signup" ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={screen === "signup" ? "At least 6 characters" : "Your password"}
                  autoComplete={screen === "signup" ? "new-password" : "current-password"}
                />
              </Field>
            )}

            <ErrorText>{error}</ErrorText>
            {info && (
              <p className="rounded-xl px-3 py-2 text-xs font-semibold" style={{ color: "#1E7D46", backgroundColor: "rgba(30,125,70,0.08)" }}>
                {info}
              </p>
            )}

            <SkiButton type="submit" disabled={busy} className="w-full">
              {busy
                ? "Please wait..."
                : screen === "forgot"
                  ? "Send recovery email"
                  : screen === "signup"
                    ? "Create Account"
                    : "Sign In"}
            </SkiButton>
          </form>

          <div className="mt-4 space-y-2 text-center text-xs">
            {screen === "signin" && (
              <>
                <p>
                  <button
                    type="button"
                    onClick={() => { setScreen("forgot"); setError(""); setInfo(""); }}
                    style={{ color: "var(--ski-accent)", fontWeight: 600 }}
                  >
                    Forgot your password?
                  </button>
                </p>
                <p style={{ color: "var(--ski-subtext)" }}>
                  New to Ski?{" "}
                  <button
                    type="button"
                    onClick={() => { setScreen("signup"); setError(""); setInfo(""); }}
                    style={{ color: "var(--ski-accent)", fontWeight: 600 }}
                  >
                    Create a new account
                  </button>
                </p>
              </>
            )}
            {screen !== "signin" && (
              <p style={{ color: "var(--ski-subtext)" }}>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => { setScreen("signin"); setError(""); setInfo(""); }}
                  style={{ color: "var(--ski-accent)", fontWeight: 600 }}
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </Card>

        <p className="mt-4 text-center text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          Your account syncs securely across iPhone, Android and PC.
        </p>
      </div>
    </div>
  );
}
