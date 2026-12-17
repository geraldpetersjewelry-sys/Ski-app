import type { CSSProperties } from "react";

export interface SkiIconProps {
  name: string;
  className?: string;
  size?: number;
}

const S = 24;
const sw = 1.8;

function strokeProps(color: string) {
  return {
    fill: "none",
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}

/** Custom SVG artwork for every Ski module and quick launcher (no Apple Shortcuts). */
export function SkiIcon({ name, className = "", size = S }: SkiIconProps) {
  const c = "var(--ski-accent)";
  const p = strokeProps(c);
  const style: CSSProperties = { width: size, height: size, flexShrink: 0 };

  const art = (() => {
    switch (name) {
      case "ai":
        return (
          <>
            <path {...p} d="M12 3c.8 4.5 1.7 5.4 6 6-4.3.6-5.2 1.5-6 6-.8-4.5-1.7-5.4-6-6 4.3-.6 5.2-1.5 6-6z" />
            <circle {...p} cx="19" cy="18" r="1.6" />
            <circle {...p} cx="5.5" cy="19" r="1.2" />
          </>
        );
      case "search":
        return (
          <>
            <circle {...p} cx="10.5" cy="10.5" r="6" />
            <path {...p} d="M15 15l5.5 5.5" />
          </>
        );
      case "deep":
        return (
          <>
            <circle {...p} cx="10.5" cy="10.5" r="6" />
            <path {...p} d="M15 15l5.5 5.5M8 10.5h5M10.5 8v5" />
          </>
        );
      case "tiktok":
        return (
          <>
            <path {...p} d="M14 4v10.5a3.75 3.75 0 11-3.75-3.75H11" />
            <path {...p} d="M14 4c.4 2.6 2.1 4.2 4.8 4.4" />
          </>
        );
      case "inbox":
        return (
          <>
            <path {...p} d="M4 6h16v12H4z" />
            <path {...p} d="M4 13h5l1.5 2h3l1.5-2h5" />
          </>
        );
      case "link":
        return (
          <>
            <path {...p} d="M10 14l4-4" />
            <path {...p} d="M8.5 12.5l-2 2a3 3 0 004.2 4.2l2-2M15.5 11.5l2-2a3 3 0 00-4.2-4.2l-2 2" />
          </>
        );
      case "convert":
        return (
          <>
            <rect {...p} x="4" y="4" width="9" height="11" rx="2" />
            <path {...p} d="M7 18h10a3 3 0 003-3v-4M17 18l2.5-2.5M17 18l-2.5-2.5" transform="translate(0,-1)" />
          </>
        );
      case "planner":
        return (
          <>
            <rect {...p} x="4" y="5" width="16" height="15" rx="3" />
            <path {...p} d="M4 10h16M9 3v4M15 3v4" />
          </>
        );
      case "notes":
        return (
          <>
            <path {...p} d="M6 4h12v16l-3-2-3 2-3-2-3 2z" />
            <path {...p} d="M9 9h6M9 13h4" />
          </>
        );
      case "expense":
        return (
          <>
            <circle {...p} cx="12" cy="12" r="8" />
            <path {...p} d="M12 7.5v9M15 9.5c-.7-1-1.8-1.5-3-1.5-1.5 0-2.8.8-2.8 2s1 1.8 2.8 2c2 .2 3 .8 3 2s-1.3 2-3 2c-1.2 0-2.3-.5-3-1.5" />
          </>
        );
      case "timer":
        return (
          <>
            <circle {...p} cx="12" cy="13" r="7.5" />
            <path {...p} d="M12 9.5V13l2.5 2M9.5 3h5" />
          </>
        );
      case "shield":
        return (
          <>
            <path {...p} d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
            <path {...p} d="M9 12l2 2 4-4" />
          </>
        );
      case "gemini":
        return (
          <>
            <path {...p} d="M12 3c.9 5 1.9 6 7 7-5.1 1-6.1 2-7 7-.9-5-1.9-6-7-7 5.1-1 6.1-2 7-7z" />
          </>
        );
      case "chatgpt":
        return (
          <>
            <path {...p} d="M12 4a4 4 0 013.9 3.1A4 4 0 0119 14a4 4 0 01-3.9 4.9A4 4 0 0112 20a4 4 0 01-3.1-1.1A4 4 0 015 14a4 4 0 013.1-6.9A4 4 0 0112 4z" />
            <path {...p} d="M9.5 12l1.8 1.8 3.4-3.6" />
          </>
        );
      case "ahmia":
        return (
          <>
            <circle {...p} cx="10.5" cy="10.5" r="6" />
            <path {...p} d="M15 15l5.5 5.5" />
            <path {...p} d="M8 10.5c1.5-2 3.5-2 5 0" />
          </>
        );
      case "instagram":
        return (
          <>
            <rect {...p} x="4" y="4" width="16" height="16" rx="4.5" />
            <circle {...p} cx="12" cy="12" r="3.6" />
            <circle cx="16.8" cy="7.2" r="1" fill={c} stroke="none" />
          </>
        );
      case "whatsapp":
        return (
          <>
            <path {...p} d="M12 4a8 8 0 00-6.9 12l-1 3.9 4-1A8 8 0 1012 4z" />
            <path {...p} d="M9.3 9c.3-.8 1.5-.9 1.8-.1l.5 1.1-.8.9c.4.9 1 1.5 1.9 1.9l.9-.8 1.1.5c.8.3.7 1.5-.1 1.8-2.6.8-6.1-2.7-5.3-5.3z" />
          </>
        );
      case "youtube":
        return (
          <>
            <rect {...p} x="3.5" y="6" width="17" height="12" rx="3.5" />
            <path {...p} d="M10.5 9.5l4.5 2.5-4.5 2.5z" />
          </>
        );
      case "gmail":
        return (
          <>
            <rect {...p} x="3.5" y="5.5" width="17" height="13" rx="2.5" />
            <path {...p} d="M4 7l8 6 8-6" />
          </>
        );
      case "google":
        return (
          <>
            <circle {...p} cx="12" cy="12" r="8" />
            <path {...p} d="M20 12h-8M12 4c2.5 2.2 3.8 5 3.8 8s-1.3 5.8-3.8 8c-2.5-2.2-3.8-5-3.8-8s1.3-5.8 3.8-8z" />
          </>
        );
      case "theme":
        return (
          <>
            <circle {...p} cx="12" cy="12" r="8" />
            <path {...p} d="M12 4a8 8 0 000 16z" fill={c} stroke="none" opacity="0.35" />
          </>
        );
      case "user":
        return (
          <>
            <circle {...p} cx="12" cy="8.5" r="3.5" />
            <path {...p} d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" />
          </>
        );
      default:
        return <circle {...p} cx="12" cy="12" r="8" />;
    }
  })();

  return (
    <svg
      viewBox={`0 0 ${S} ${S}`}
      style={style}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {art}
    </svg>
  );
}

export function IconBadge({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl"
      style={{
        width: size,
        height: size,
        backgroundColor: "var(--ski-highlight)",
        border: "1px solid var(--ski-border)",
      }}
    >
      <SkiIcon name={name} size={Math.round(size * 0.56)} />
    </span>
  );
}
