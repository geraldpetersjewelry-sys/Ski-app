import type { ReactNode, CSSProperties, ButtonHTMLAttributes } from "react";

export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`rounded-2xl p-4 ski-fade ${className}`}
      style={{
        backgroundColor: "var(--ski-card)",
        border: "1px solid var(--ski-border)",
        boxShadow: "0 1px 2px rgba(34,32,30,0.04), 0 4px 16px rgba(34,32,30,0.05)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <h2
      className="flex items-center gap-2 text-lg font-semibold mb-3"
      style={{ color: "var(--ski-text)" }}
    >
      {icon}
      {children}
    </h2>
  );
}

interface SkiButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger";
  children: ReactNode;
}

export function SkiButton({ variant = "primary", className = "", children, ...rest }: SkiButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none";
  const styles: Record<string, CSSProperties> = {
    primary: {
      backgroundColor: "var(--ski-accent)",
      color: "#FFFFFF",
      boxShadow: "0 2px 8px rgba(34,32,30,0.12)",
    },
    ghost: {
      backgroundColor: "var(--ski-highlight)",
      color: "var(--ski-text)",
      border: "1px solid var(--ski-border)",
    },
    danger: { backgroundColor: "#C0392B", color: "#FFFFFF" },
  };
  return (
    <button className={`${base} ${className}`} style={styles[variant]} {...rest}>
      {children}
    </button>
  );
}

export function Tag({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
      style={{
        backgroundColor: color ?? "var(--ski-highlight)",
        color: color ? "#FFFFFF" : "var(--ski-accent)",
      }}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>
        {label}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all focus:ring-2";

export function inputStyle(): CSSProperties {
  return {
    backgroundColor: "var(--ski-bg)",
    color: "var(--ski-text)",
    border: "1px solid var(--ski-border)",
  };
}

export function focusRingStyle(): CSSProperties {
  return {
    // @ts-expect-error CSS custom property for ring color
    "--tw-ring-color": "var(--ski-accent)",
  };
}

export function Spinner() {
  return (
    <span
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]"
      aria-label="Loading"
    />
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <div
      className="rounded-2xl px-4 py-10 text-center text-sm ski-fade"
      style={{ color: "var(--ski-subtext)", backgroundColor: "var(--ski-card)", border: "1px dashed var(--ski-border)" }}
    >
      {children}
    </div>
  );
}
