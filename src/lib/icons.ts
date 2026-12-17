export type IconPresetId = "ski-crest" | "compass-star" | "ai-spark" | "monogram";

export interface IconPreset {
  id: IconPresetId;
  name: string;
}

export const ICON_PRESETS: IconPreset[] = [
  { id: "ski-crest", name: "Ski Gold Crest" },
  { id: "compass-star", name: "Compass Star" },
  { id: "ai-spark", name: "AI Spark" },
  { id: "monogram", name: "Minimal Monogram" },
];

export interface IconPalette {
  accent: string;
  bg: string;
  text: string;
  letter?: string;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildSkiIconSvg(preset: string, palette: IconPalette): string {
  const a = esc(palette.accent);
  const bg = esc(palette.bg);
  const tx = esc(palette.text);
  const letter = (palette.letter || "S").slice(0, 2).toUpperCase();

  switch (preset) {
    case "compass-star":
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><path d="M32 8 L37 27 L56 32 L37 37 L32 56 L27 37 L8 32 L27 27 Z" fill="${a}"/><circle cx="32" cy="32" r="5" fill="${bg}"/></svg>`;
    case "ai-spark":
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><path d="M32 10 C34 22 36 24 48 26 C36 28 34 30 32 42 C30 30 28 28 16 26 C28 24 30 22 32 10 Z" fill="${a}"/><circle cx="48" cy="46" r="4" fill="${a}" opacity="0.7"/><circle cx="18" cy="48" r="3" fill="${a}" opacity="0.5"/></svg>`;
    case "monogram":
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${a}"/><text x="32" y="43" font-family="Georgia, serif" font-size="30" font-weight="bold" text-anchor="middle" fill="${bg}">${esc(letter)}</text></svg>`;
    case "ski-crest":
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><path d="M20 44 L36 20 L44 20 L28 44 Z" fill="${a}"/><path d="M20 20 L28 20 L44 44 L36 44 Z" fill="${a}" opacity="0.55"/><circle cx="32" cy="32" r="26" fill="none" stroke="${a}" stroke-width="3" opacity="0.6"/></svg>`;
  }
}

export function buildCustomIconSvg(dataUrl: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#FFFFFF"/><image href="${esc(dataUrl)}" width="64" height="64" preserveAspectRatio="xMidYMid slice"/></svg>`;
}

export function buildIconSvg(preset: string, palette: IconPalette, customIcon?: string | null): string {
  if (preset === "custom" && customIcon) return buildCustomIconSvg(customIcon);
  return buildSkiIconSvg(preset, palette);
}
