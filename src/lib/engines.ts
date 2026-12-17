export interface SearchEngine {
  id: string;
  name: string;
  url: string;
  dark?: boolean;
}

export const ENGINES: SearchEngine[] = [
  { id: "google", name: "Google", url: "https://www.google.com/search?q=" },
  { id: "duckduckgo", name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  { id: "brave", name: "Brave", url: "https://search.brave.com/search?q=" },
  { id: "bing", name: "Bing", url: "https://www.bing.com/search?q=" },
  { id: "youtube", name: "YouTube", url: "https://www.youtube.com/results?search_query=" },
  { id: "scholar", name: "Scholar", url: "https://scholar.google.com/scholar?q=" },
  { id: "ahmia", name: "Ahmia (Dark Web)", url: "https://ahmia.fi/search/?q=", dark: true },
];

export function engineUrl(engine: SearchEngine, query: string): string {
  return engine.url + encodeURIComponent(query);
}

export interface QuickLink {
  name: string;
  url: string;
  icon: string;
}

export const QUICK_LINKS: QuickLink[] = [
  { name: "Gemini", url: "https://gemini.google.com/", icon: "gemini" },
  { name: "ChatGPT", url: "https://chatgpt.com/", icon: "chatgpt" },
  { name: "Google", url: "https://www.google.com/", icon: "google" },
  { name: "YouTube", url: "https://www.youtube.com/", icon: "youtube" },
  { name: "Gmail", url: "https://mail.google.com/", icon: "gmail" },
  { name: "Ahmia", url: "https://ahmia.fi/", icon: "ahmia" },
  { name: "TikTok", url: "https://www.tiktok.com/", icon: "tiktok" },
  { name: "Instagram", url: "https://www.instagram.com/", icon: "instagram" },
  { name: "WhatsApp", url: "https://web.whatsapp.com/", icon: "whatsapp" },
];
