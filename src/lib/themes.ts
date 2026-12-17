export interface ThemePreset {
  id: string;
  name: string;
  bg: string;
  card: string;
  highlight: string;
  accent: string;
  text: string;
  subtext: string;
  border: string;
  isDark: boolean;
}

export const THEMES: ThemePreset[] = [
  {
    id: "warm-cream",
    name: "Warm Cream & Gold",
    bg: "#FAF8F5",
    card: "#FFFFFF",
    highlight: "#F4E6E6",
    accent: "#B8860B",
    text: "#22201E",
    subtext: "#6B6459",
    border: "#EDE6DC",
    isDark: false,
  },
  {
    id: "obsidian-gold",
    name: "Obsidian & Gold",
    bg: "#12110F",
    card: "#1C1A17",
    highlight: "#2E2518",
    accent: "#D4A017",
    text: "#F5F2EB",
    subtext: "#A39A8B",
    border: "#2A2620",
    isDark: true,
  },
  {
    id: "blush-espresso",
    name: "Soft Blush & Espresso",
    bg: "#FDF6F6",
    card: "#FFFFFF",
    highlight: "#F4E6E6",
    accent: "#9E6B2B",
    text: "#241D1B",
    subtext: "#7A6A60",
    border: "#F0E2E2",
    isDark: false,
  },
  {
    id: "midnight-amber",
    name: "Midnight Slate & Amber",
    bg: "#0F141A",
    card: "#18202A",
    highlight: "#25303D",
    accent: "#E09F3E",
    text: "#F0F4F8",
    subtext: "#8B99A8",
    border: "#25303D",
    isDark: true,
  },
];

export function getTheme(id: string): ThemePreset {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function applyThemeVariables(theme: ThemePreset) {
  const root = document.documentElement;
  root.style.setProperty("--ski-bg", theme.bg);
  root.style.setProperty("--ski-card", theme.card);
  root.style.setProperty("--ski-highlight", theme.highlight);
  root.style.setProperty("--ski-accent", theme.accent);
  root.style.setProperty("--ski-text", theme.text);
  root.style.setProperty("--ski-subtext", theme.subtext);
  root.style.setProperty("--ski-border", theme.border);

  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", theme.bg);
}
