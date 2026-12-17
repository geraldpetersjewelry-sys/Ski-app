export default function SkiRobot({ size = 140 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
      className="ski-robot"
    >
      {/* antenna */}
      <line x1="70" y1="14" x2="70" y2="30" stroke="var(--ski-accent)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="70" cy="12" r="7" fill="var(--ski-accent)" className="ski-antenna" />

      {/* ears / headphones */}
      <rect x="8" y="60" width="16" height="34" rx="8" fill="var(--ski-accent)" opacity="0.85" />
      <rect x="116" y="60" width="16" height="34" rx="8" fill="var(--ski-accent)" opacity="0.85" />

      {/* head */}
      <rect x="24" y="30" width="92" height="78" rx="24" fill="var(--ski-card)" stroke="var(--ski-accent)" strokeWidth="4" />

      {/* visor */}
      <rect x="34" y="44" width="72" height="36" rx="16" fill="var(--ski-highlight)" />

      {/* eyes (blink) */}
      <g className="ski-eyes">
        <circle cx="54" cy="62" r="7" fill="var(--ski-accent)" />
        <circle cx="86" cy="62" r="7" fill="var(--ski-accent)" />
        {/* eye shine */}
        <circle cx="56.5" cy="59.5" r="2" fill="var(--ski-card)" />
        <circle cx="88.5" cy="59.5" r="2" fill="var(--ski-card)" />
      </g>

      {/* mouth */}
      <path
        d="M56 92 Q70 102 84 92"
        stroke="var(--ski-accent)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      {/* cheek dots */}
      <circle cx="38" cy="82" r="2.5" fill="var(--ski-accent)" opacity="0.5" />
      <circle cx="102" cy="82" r="2.5" fill="var(--ski-accent)" opacity="0.5" />
    </svg>
  );
}
