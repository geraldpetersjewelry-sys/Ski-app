import { useEffect, useState } from "react";
import { LogOut, Menu, X, Sparkles, UserRound, Home } from "lucide-react";
import { AuthProvider, useAuth } from "./lib/auth";
import { getTheme, applyThemeVariables, THEMES } from "./lib/themes";
import { updatePageIcons } from "./lib/pageIcons";
import { QUICK_LINKS } from "./lib/engines";
import { SkiButton } from "./components/ui";
import { SkiIcon, IconBadge } from "./components/SkiIcon";
import AuthScreen from "./components/AuthScreen";
import ProfileSettings from "./components/ProfileSettings";
import SkiAiPage from "./components/SkiAiPage";
import CodeStudio from "./components/CodeStudio";
import LinkRunner from "./components/LinkRunner";
import DocumentConverter from "./components/DocumentConverter";
import Tasks from "./components/Tasks";
import Notes from "./components/Notes";
import Expenses from "./components/Expenses";
import Pomodoro from "./components/Pomodoro";
import AdminConsole from "./components/AdminConsole";

const VIEWS = [
  "home", "ask", "code", "links", "convert",
  "tasks", "notes", "expenses", "timer", "admin",
] as const;
type ViewId = (typeof VIEWS)[number];

function viewFromLocation(): ViewId {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return (VIEWS as readonly string[]).includes(hash) ? (hash as ViewId) : "home";
}

const NAV: Array<{ id: ViewId; label: string; icon: string; desc: string }> = [
  { id: "ask", label: "Ski (Ai)", icon: "ai", desc: "Chat with Ski - answers, research, commands" },
  { id: "code", label: "Code Studio", icon: "convert", desc: "Write & run Python, Node.js, Java and C++" },
  { id: "links", label: "Link Task Runner", icon: "link", desc: "Safety-check & extract work from any link" },
  { id: "convert", label: "Document Converter", icon: "convert", desc: "JPG to PDF, DOCX, CSV, XLSX and more" },
  { id: "tasks", label: "Tasks & Reminders", icon: "planner", desc: "Smart tasks with timed alerts" },
  { id: "notes", label: "Notes & Study Vault", icon: "notes", desc: "Searchable notes, PDF & DOCX summaries" },
  { id: "expenses", label: "Expenses & Budget", icon: "expense", desc: "Income, spending and balance" },
  { id: "timer", label: "Focus Timer", icon: "timer", desc: "Pomodoro focus sessions with alarms" },
];

const TABS: Array<{ id: ViewId; label: string; icon: string }> = [
  { id: "home", label: "Home", icon: "ai" },
  { id: "ask", label: "Ski (Ai)", icon: "ai" },
  { id: "tasks", label: "Tasks", icon: "planner" },
  { id: "code", label: "Code", icon: "convert" },
];

function Shell() {
  const { session, user, profile, loading, refreshProfile, signOut } = useAuth();
  const [view, setViewState] = useState<ViewId>(viewFromLocation);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  // Every page change pushes a history entry, so the iPhone back-swipe and the
  // Android back button move between pages instead of leaving the app.
  const setView = (next: ViewId) => {
    if (next !== view) {
      window.history.pushState({ skiView: next }, "", `#${next}`);
    }
    setViewState(next);
    setMenuOpen(false);
  };

  useEffect(() => {
    if (window.location.hash !== `#${view}`) {
      window.history.replaceState({ skiView: view }, "", `#${view}`);
    }
    const onPop = (event: PopStateEvent) => {
      const state = event.state as { skiView?: ViewId; skiProfile?: boolean } | null;
      const next = state?.skiView && (VIEWS as readonly string[]).includes(state.skiView)
        ? state.skiView
        : viewFromLocation();
      setViewState(next);
      setMenuOpen(false);
      setShowProfile(Boolean(state?.skiProfile));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [view]);

  const openProfile = () => {
    window.history.pushState({ skiView: view, skiProfile: true }, "");
    setShowProfile(true);
  };

  const closeProfile = () => {
    window.history.back();
  };

  const theme = getTheme(profile?.theme ?? "warm-cream");
  const isAdmin = profile?.role === "admin" || profile?.role === "founder";

  useEffect(() => {
    applyThemeVariables(theme);
  }, [theme]);

  useEffect(() => {
    if (!profile) return;
    updatePageIcons({
      preset: profile.web_icon,
      customIcon: profile.custom_icon,
      palette: {
        accent: theme.accent,
        bg: theme.card,
        text: theme.text,
        letter: profile.username.slice(0, 1).toUpperCase(),
      },
    });
  }, [profile?.web_icon, profile?.custom_icon, theme]);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center" style={{ backgroundColor: "var(--ski-bg)" }}>
        <div
          className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl text-3xl font-bold"
          style={{ backgroundColor: "var(--ski-accent)", color: "#fff", fontFamily: "Georgia, serif" }}
        >
          S
        </div>
      </div>
    );
  }

  if (!session || !user || !profile) {
    return <AuthScreen />;
  }

  if (profile.suspended) {
    return (
      <div
        className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: "var(--ski-bg)" }}
      >
        <h1 className="text-2xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
          Account suspended
        </h1>
        <p className="mt-2 max-w-sm text-sm" style={{ color: "var(--ski-subtext)" }}>
          Your Ski access has been paused by an administrator. Contact support if you believe this is a mistake.
        </p>
        <SkiButton variant="ghost" className="mt-6" onClick={signOut}>
          Sign out
        </SkiButton>
      </div>
    );
  }

  const currentNav = NAV.find((n) => n.id === view);

  const content = (() => {
    switch (view) {
      case "ask": return <SkiAiPage />;
      case "code": return <CodeStudio />;
      case "links": return <LinkRunner />;
      case "convert": return <DocumentConverter />;
      case "tasks": return <Tasks />;
      case "notes": return <Notes />;
      case "expenses": return <Expenses />;
      case "timer": return <Pomodoro />;
      case "admin": return <AdminConsole myId={user.id} />;
      default: return null;
    }
  })();

  return (
    <div className="min-h-[100dvh]" style={{ backgroundColor: "var(--ski-bg)" }}>
      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b"
        style={{
          backgroundColor: "var(--ski-card)",
          borderColor: "var(--ski-border)",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          <button
            className="rounded-xl p-2 active:scale-90 transition-transform lg:hidden"
            style={{ color: "var(--ski-text)" }}
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <button
            onClick={() => setView("home")}
            className="flex min-w-0 items-center gap-2"
            aria-label="Ski home"
          >
            <IconBadge name="ai" size={36} />
            <span className="text-xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
              Ski
            </span>
          </button>

          <div className="flex-1" />

          <span
            className="hidden truncate text-sm font-semibold sm:block"
            style={{ color: "var(--ski-text)" }}
          >
            Hello {profile.username}
          </span>

          <button
            onClick={openProfile}
            className="rounded-xl p-2 active:scale-90 transition-transform"
            style={{ color: "var(--ski-text)" }}
            aria-label="Profile & settings"
          >
            <UserRound size={20} />
          </button>
          <button
            onClick={signOut}
            className="rounded-xl p-2 active:scale-90 transition-transform"
            style={{ color: "var(--ski-subtext)" }}
            aria-label="Sign out"
          >
            <LogOut size={20} />
          </button>
        </div>
        <div className="px-4 pb-3 sm:hidden">
          <span className="text-base font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            Hello {profile.username}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4" style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom))" }}>
        {view === "home" ? (
          <HomeView
            username={profile.username}
            themeId={profile.theme}
            onNavigate={setView}
            isAdmin={isAdmin}
            isFounder={profile.role === "founder"}
          />
        ) : (
          <div className="ski-fade">
            {currentNav && (
              <div className="mb-4 flex items-center gap-3">
                <IconBadge name={currentNav.icon} size={42} />
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
                    {currentNav.label}
                  </h1>
                  <p className="text-xs" style={{ color: "var(--ski-subtext)" }}>{currentNav.desc}</p>
                </div>
              </div>
            )}
            {content}
          </div>
        )}
      </main>

      {/* Mobile bottom tabs */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t lg:hidden"
        style={{
          backgroundColor: "var(--ski-card)",
          borderColor: "var(--ski-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {TABS.map((tab) => {
            const active = view === tab.id || (tab.id === "home" && view === "home");
            return (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className="flex flex-col items-center gap-0.5 py-2 transition-colors"
                style={{ color: active ? "var(--ski-accent)" : "var(--ski-subtext)" }}
              >
                <span
                  className="flex h-7 w-12 items-center justify-center rounded-full transition-all"
                  style={{ backgroundColor: active ? "var(--ski-highlight)" : "transparent" }}
                >
                  {tab.id === "home" ? <Home size={19} /> : <SkiIcon name={tab.icon} size={19} />}
                </span>
                <span className="text-[10px] font-bold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} onClick={() => setMenuOpen(false)}>
          <div
            className="h-full w-72 max-w-[80vw] overflow-y-auto p-4 ski-sheet"
            style={{
              backgroundColor: "var(--ski-card)",
              paddingTop: "calc(1rem + env(safe-area-inset-top))",
              paddingBottom: "calc(1rem + env(safe-area-inset-bottom))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-lg font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>Ski</span>
              <button onClick={() => setMenuOpen(false)} className="rounded-lg p-2" style={{ color: "var(--ski-text)" }} aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <NavList onNavigate={(v) => { setView(v); setMenuOpen(false); }} isAdmin={isAdmin} activeView={view} />
          </div>
        </div>
      )}

      {/* Desktop side nav */}
      <nav
        className="fixed bottom-0 left-0 top-16 z-30 hidden w-60 overflow-y-auto border-r p-4 lg:block"
        style={{ backgroundColor: "var(--ski-card)", borderColor: "var(--ski-border)" }}
      >
        <NavList onNavigate={setView} isAdmin={isAdmin} activeView={view} />
      </nav>
      <style>{`@media (min-width: 1024px) { main { margin-left: 15rem; } }`}</style>

      {showProfile && <ProfileSettings onClose={closeProfile} />}
    </div>
  );
}

function NavList({
  onNavigate,
  isAdmin,
  activeView,
}: {
  onNavigate: (v: ViewId) => void;
  isAdmin: boolean;
  activeView?: ViewId;
}) {
  return (
    <div className="space-y-1">
      <NavItem id="home" label="Home" icon="ai" onNavigate={onNavigate} active={activeView === "home"} />
      {NAV.map((n) => (
        <NavItem key={n.id} id={n.id} label={n.label} icon={n.icon} onNavigate={onNavigate} active={activeView === n.id} />
      ))}
      {isAdmin && (
        <NavItem id="admin" label="Admin Console" icon="shield" onNavigate={onNavigate} active={activeView === "admin"} />
      )}
    </div>
  );
}

function NavItem({
  id,
  label,
  icon,
  onNavigate,
  active,
}: {
  id: ViewId;
  label: string;
  icon: string;
  onNavigate: (v: ViewId) => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={() => onNavigate(id)}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors"
      style={
        active
          ? { backgroundColor: "var(--ski-highlight)", color: "var(--ski-accent)" }
          : { color: "var(--ski-text)" }
      }
    >
      <SkiIcon name={icon} size={19} />
      {label}
    </button>
  );
}

function HomeView({
  username,
  themeId,
  onNavigate,
  isAdmin,
  isFounder,
}: {
  username: string;
  themeId: string;
  onNavigate: (v: ViewId) => void;
  isAdmin: boolean;
  isFounder: boolean;
}) {
  const theme = getTheme(themeId);
  const roleLabel = isFounder ? "Founder & Super-Admin" : isAdmin ? "Admin" : "Member";

  return (
    <div className="space-y-6 ski-fade">
      <div
        className="rounded-3xl p-6 text-center"
        style={{
          backgroundColor: "var(--ski-card)",
          border: "1px solid var(--ski-border)",
          boxShadow: "0 1px 2px rgba(34,32,30,0.04), 0 4px 16px rgba(34,32,30,0.05)",
        }}
      >
        <h1 className="text-3xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
          Hello {username}
        </h1>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm" style={{ color: "var(--ski-subtext)" }}>
          <Sparkles size={14} style={{ color: "var(--ski-accent)" }} />
          {roleLabel} - your everyday AI assistant is ready
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {THEMES.map((t) => (
            <span
              key={t.id}
              title={t.name}
              className="h-5 w-5 rounded-full"
              style={{
                backgroundColor: t.accent,
                border: t.id === themeId ? "2px solid var(--ski-text)" : "2px solid transparent",
              }}
            />
          ))}
          <span className="ml-1 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
            {theme.name}
          </span>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide" style={{ color: "var(--ski-subtext)" }}>
          Modules
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => onNavigate(n.id)}
              className="rounded-2xl p-4 text-left transition-transform active:scale-[0.97]"
              style={{
                backgroundColor: "var(--ski-card)",
                border: "1px solid var(--ski-border)",
                boxShadow: "0 1px 2px rgba(34,32,30,0.04), 0 4px 16px rgba(34,32,30,0.05)",
              }}
            >
              <IconBadge name={n.icon} size={44} />
              <p className="mt-2.5 text-sm font-bold leading-tight" style={{ color: "var(--ski-text)" }}>{n.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "var(--ski-subtext)" }}>{n.desc}</p>
            </button>
          ))}
          {isAdmin && (
            <button
              onClick={() => onNavigate("admin")}
              className="rounded-2xl p-4 text-left transition-transform active:scale-[0.97]"
              style={{
                backgroundColor: "var(--ski-card)",
                border: "1px solid var(--ski-accent)",
                boxShadow: "0 1px 2px rgba(34,32,30,0.04), 0 4px 16px rgba(34,32,30,0.05)",
              }}
            >
              <IconBadge name="shield" size={44} />
              <p className="mt-2.5 text-sm font-bold leading-tight" style={{ color: "var(--ski-text)" }}>Admin Console</p>
              <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "var(--ski-subtext)" }}>
                Manage users, roles & app settings
              </p>
            </button>
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide" style={{ color: "var(--ski-subtext)" }}>
          Quick launch
        </h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_LINKS.map((l) => (
            <button
              key={l.name}
              onClick={() => window.open(l.url, "_blank")}
              className="flex items-center gap-2 rounded-full py-2 pl-2 pr-4 text-xs font-bold transition-transform active:scale-95"
              style={{ backgroundColor: "var(--ski-card)", border: "1px solid var(--ski-border)", color: "var(--ski-text)" }}
            >
              <IconBadge name={l.icon} size={26} />
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <p className="text-center text-[11px]" style={{ color: "var(--ski-subtext)", paddingBottom: "0.5rem" }}>
        Ski works on iPhone, Android and PC. Install it to your Home Screen for the full app experience.
      </p>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    updatePageIcons({
      preset: "ski-crest",
      customIcon: null,
      palette: { accent: "#B8860B", bg: "#FFFFFF", text: "#22201E", letter: "S" },
    });
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
