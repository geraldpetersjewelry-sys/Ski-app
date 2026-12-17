import { useState } from "react";
import { Check, Upload, RefreshCw } from "lucide-react";
import { THEMES, type ThemePreset } from "../lib/themes";
import { ICON_PRESETS, buildSkiIconSvg, type IconPalette } from "../lib/icons";
import { fileToCompactDataUrl } from "../lib/pageIcons";
import { SkiButton } from "./ui";

interface Props {
  theme: ThemePreset;
  iconPreset: string;
  customIcon: string | null;
  onThemeChange: (id: string) => void;
  onIconChange: (preset: string, customIcon: string | null) => void;
  letter?: string;
}

export default function ThemeIconPicker({
  theme,
  iconPreset,
  customIcon,
  onThemeChange,
  onIconChange,
  letter,
}: Props) {
  const [busy, setBusy] = useState(false);
  const palette: IconPalette = {
    accent: theme.accent,
    bg: theme.isDark ? theme.card : theme.card,
    text: theme.text,
    letter,
  };

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToCompactDataUrl(file);
      onIconChange("custom", dataUrl);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-bold" style={{ color: "var(--ski-text)" }}>Theme</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onThemeChange(t.id)}
              className="relative rounded-xl p-2.5 text-left transition-transform active:scale-[0.97]"
              style={{
                backgroundColor: t.bg,
                border: `2px solid ${t.id === theme.id ? t.accent : t.border}`,
              }}
            >
              <div className="mb-1.5 flex gap-1">
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: t.bg, border: `1px solid ${t.border}` }} />
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: t.accent }} />
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: t.card, border: `1px solid ${t.border}` }} />
              </div>
              <span className="block text-[11px] font-semibold leading-tight" style={{ color: t.text }}>
                {t.name}
              </span>
              {t.id === theme.id && (
                <span
                  className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                  style={{ backgroundColor: t.accent, color: "#fff" }}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold" style={{ color: "var(--ski-text)" }}>App & Tab Icon</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {ICON_PRESETS.map((preset) => {
            const active = iconPreset === preset.id;
            const svg = buildSkiIconSvg(preset.id, palette);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onIconChange(preset.id, null)}
                className="flex flex-col items-center gap-1 rounded-xl p-2 transition-transform active:scale-[0.97]"
                style={{ border: `2px solid ${active ? theme.accent : "transparent"}`, backgroundColor: "var(--ski-bg)" }}
              >
                <img src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt={preset.name} className="h-10 w-10 rounded-lg" />
                <span className="text-center text-[10px] leading-tight" style={{ color: "var(--ski-subtext)" }}>
                  {preset.name}
                </span>
              </button>
            );
          })}

          <label
            className="flex cursor-pointer flex-col items-center gap-1 rounded-xl p-2"
            style={{ border: `2px solid ${iconPreset === "custom" ? theme.accent : "transparent"}`, backgroundColor: "var(--ski-bg)" }}
          >
            {iconPreset === "custom" && customIcon ? (
              <img src={customIcon} alt="Custom icon" className="h-10 w-10 rounded-lg object-cover" />
            ) : (
              <span
                className="flex h-10 w-10 items-center justify-center rounded-lg"
                style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-accent)" }}
              >
                {busy ? <RefreshCw size={16} className="animate-spin" /> : <Upload size={16} />}
              </span>
            )}
            <span className="text-center text-[10px] leading-tight" style={{ color: "var(--ski-subtext)" }}>
              Upload
            </span>
            <input type="file" accept=".png,.jpg,.jpeg,.svg,.webp,image/*" className="hidden" onChange={handleFile} disabled={busy} />
          </label>
        </div>
        <p className="mt-2 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          On iPhone Safari, remove and re-add Ski to your Home Screen to refresh a pinned icon.
        </p>
      </div>

      {customIcon && iconPreset === "custom" && (
        <SkiButton variant="ghost" onClick={() => onIconChange("ski-crest", null)}>
          Remove custom icon
        </SkiButton>
      )}
    </div>
  );
}
