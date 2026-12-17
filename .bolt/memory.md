# Project memory

## Product intent & audience

- **Ski** — an "Everyday AI Personal Assistant" super-app: single-user productivity + AI assistant + launcher hub, built as an installable PWA (no native store builds).
- Modules: Ask Ski AI (multi-engine/deep search), TikTok Hub, Website Link Task Runner, document converters, Tasks & reminders, Notes & Study Vault, Expense tracker, Pomodoro timer, quick launchers.
- Audience: single founder-led operation; mobile-first with clean desktop support.
- Ask Ski AI is a general-purpose assistant that **acts like a search engine itself** — the user wants to stay in-app rather than going to Google; answers go beyond in-app queries and are well-researched before delivery.
- User positions Ski as an **18+ app**: no censored wording in AI responses; wants hidden-profile logins to third-party services and a location changer (see Decisions).

## Brand personality & voice

- Warm, premium, personal — "gold on cream" luxury feel rather than cold SaaS.
- Assistant voice: friendly, capable, action-oriented; honest about limitations (TikTok auto-following blocked, `.onion` needs Tor Browser, iPhone re-add to Home Screen to refresh pinned icons).
- Greeting pattern: "Hello [username]" header after login.

## Visual design & UX direction

- Four theme presets via CSS variables, live-switched (updates `<meta theme-color>` and SVG icon palettes): Warm Cream & Gold (default), Obsidian & Gold (dark), Soft Blush & Espresso, Midnight Slate & Amber.
- Base styles pin Warm Cream & Gold at page level to prevent white flash before theme loads.
- Custom inline SVG icon set for modules/launchers (beyond lucide-react); Theme & Icon customizer: favicon presets, image upload, letter/emblem — updates favicon, apple-touch-icon, dynamic manifest.
- **Login screen (built)**: live animated Ski robot head — theme-aware inline SVG with bobbing motion, pulsing antenna, blinking eyes — above the sign-in form; wallpaper-style scatter of "ski" text as background. Exclusive to login screen.
- **Mobile compatibility pass (done)**: ≥16px inputs (no iOS auto-zoom); safe-area insets; wrapping rows; timer ring scales; no horizontal scroll.
- **Mobile navigation**: bottom tab bar (Home, Ask AI, Tasks, TikTok); full module list in menu drawer.
- **Back-swipe navigation (done)**: all pages wired into browser history; back-swipe also closes the profile settings sheet.
- **Polish patterns**: soft layered card shadows; fade-in on module open; modals slide up like native bottom sheets; designed dashed-outline empty states; pressed-state animations, theme-aware focus rings, slim theme-matched desktop scrollbars.
- Deep-link launchers with web fallbacks, 1-tap action pills, status tags on submissions, daily pacing tracker.

## Decisions, constraints & rationale

- Stack: Vite + React, JSX, Tailwind, lucide-react only; `@/` path alias (per `.bolt/prompt`).
- Supabase backend: schema from scratch; RLS on all tables; email + username + password auth with show/hide toggles; username uniqueness checks on profile edit.
- Server secrets expected: `AI_API_KEY` for the `ski-ai` Edge Function; optional per-user AI key override in Profile & Settings. Never commit/display secret values.
- AI provider keys must be Gemini (`AIza...`) or OpenAI (`sk-...`); rejected personal keys fall back to the shared app key and then the server secret.
- The `ski-ai` Edge Function uses the server-side Google Gen AI and OpenAI SDKs; provider keys must never be exposed in the browser bundle.
- **AI resilience + research engine**: `ski-ai` retries overloaded Gemini models with backoff, then falls back through backup models; users see a friendly "all models busy" message only in total outage.
- **Deep Search**: two-pass research engine — plans three search angles, researches in parallel with live web search, cross-checks (agreement/contradiction flags), synthesizes with source list. Slower than Ask mode by design.
- **Ask mode always does live web search** — replaces Google for news, prices, current events.
- **18+ uncensored mode (built)**: toggle in Profile & Settings with adult confirmation. AI answers mature/legal topics directly — no word filters or lectures — while staying factual and refusing illegal/dangerous help.
- **Location changer (built)**: Profile & Settings field for any city/area/country; used by Ski AI for local results, weather, prices, "near me". Stored on-device only; editable/clearable.
- **Hidden-profile third-party logins: not built, needs design pass.** Holding hidden credentials for other services conflicts with those services' rules (e.g. TikTok blocks third-party logins); direction is per-service official sign-in, not a generic hidden profile. Revisit next session.
- Document conversion client-side (jsPDF, mammoth, SheetJS); image-to-PDF has explicit **Save PDF** button plus auto-save. Link runner via server-side fetch or `https://r.jina.ai/`.
- Timer alarms: five sounds with picker + test button; persisted in profile preferences.
- Role system: founder email hardcoded as permanent Founder; admin console for promote/demote/suspend.
- Deep links: `tiktok://messages` / `snssdk1233://messages`, `tiktok://user/profile/...` with web fallbacks; multi-engine query URL set (Google, DuckDuckGo, Brave, Bing, YouTube, Scholar, Ahmia).
- Project state: typecheck and production build pass; deploy `ski-ai` after changes to its Edge Function.

## Open questions & assumptions

- **Hidden-profile login feature**: await user's next-session input; needs a per-service official-OAuth design pass rather than stored hidden credentials.
- On-device verification pending (assistant can't test in preview): 503/model-fallback fix (e.g. query "python"), Deep Search wait tolerance, alarm picker audio, back-swipe gestures, 18+ mode behavior, location changer effect on answers.
- TikTok OAuth (Login Kit / Business Messaging API) remains config UI only until Client Key + Redirect URI supplied and backend flow built.
- Tor-dependent `.onion` flows are guidance-only (Ahmia clearnet gateway).
- No automated tests; verification is build + typecheck only.