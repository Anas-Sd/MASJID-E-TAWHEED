import type { PrayerKey } from "@/lib/types";

export function CornerMinaretLantern({ side }: { side: "left" | "right" }) {
  const flip = side === "right" ? "scale(-1, 1)" : undefined;
  return (
    <svg
      viewBox="0 0 90 120"
      className="pointer-events-none h-full w-auto select-none opacity-95"
      style={{ transform: flip }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`dome-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#148056" />
          <stop offset="100%" stopColor="#073b26" />
        </linearGradient>
        <linearGradient id={`gold-${side}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fae49c" />
          <stop offset="50%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#9c7316" />
        </linearGradient>
      </defs>

      {/* Distant minaret */}
      <g opacity="0.82">
        <rect x="34" y="42" width="12" height="78" fill="#efe6c8" stroke="#c8a449" strokeWidth="1" />
        <rect x="31" y="54" width="18" height="4" rx="1" fill={`url(#gold-${side})`} />
        <path d="M33 42 C33 27 47 27 47 42 Z" fill={`url(#dome-${side})`} stroke={`url(#gold-${side})`} strokeWidth="1" />
        <line x1="40" y1="21" x2="40" y2="28" stroke={`url(#gold-${side})`} strokeWidth="1.5" />
        <circle cx="40" cy="20" r="2" fill="#f7df8d" />
      </g>

      {/* Secondary green dome */}
      <g opacity="0.9">
        <path d="M2 104 C2 78 30 78 30 104 Z" fill={`url(#dome-${side})`} stroke={`url(#gold-${side})`} strokeWidth="1.2" />
        <rect x="0" y="103" width="32" height="17" fill="#efe6c8" />
        <line x1="16" y1="71" x2="16" y2="79" stroke={`url(#gold-${side})`} strokeWidth="1.5" />
      </g>

      {/* Hanging lantern */}
      <line x1="18" y1="0" x2="18" y2="22" stroke={`url(#gold-${side})`} strokeWidth="1.8" />
      <path d="M10 24 L26 24 L22 19 L14 19 Z" fill={`url(#gold-${side})`} />
      <path d="M10 24 L26 24 L28 40 L21 48 L15 48 L8 40 Z" fill="#ffeb99" stroke={`url(#gold-${side})`} strokeWidth="1.8" />
      <ellipse cx="18" cy="35" rx="4.5" ry="7" fill="#fff8d6" opacity="0.9" />
      <path d="M15 48 L21 48 L18 54 Z" fill={`url(#gold-${side})`} />
    </svg>
  );
}

export function BottomArabesqueCorner({ side }: { side: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`pointer-events-none h-10 w-10 sm:h-12 sm:w-12 select-none ${
        side === "right" ? "-scale-x-100" : ""
      }`}
      aria-hidden="true"
    >
      <path
        d="M0 80 L0 12 Q18 32 14 54 Q34 52 54 66 Q32 70 68 80 Z"
        fill="#0b5538"
        stroke="#d4af37"
        strokeWidth="1.5"
      />
      <path
        d="M4 76 L4 34 Q18 50 42 76 Z"
        fill="none"
        stroke="#f3d678"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <circle cx="14" cy="64" r="3" fill="#f3d678" />
    </svg>
  );
}

export function MosqueSilhouette() {
  return (
    <svg
      viewBox="0 0 400 44"
      preserveAspectRatio="xMidYMax meet"
      className="pointer-events-none h-full w-full select-none"
      aria-hidden="true"
    >
      {/* Side minarets */}
      <rect x="66" y="14" width="5" height="30" fill="#0c4c33" />
      <path d="M65 14 Q68.5 6 72 14 Z" fill="#0c4c33" />
      <rect x="329" y="14" width="5" height="30" fill="#0c4c33" />
      <path d="M328 14 Q331.5 6 335 14 Z" fill="#0c4c33" />

      {/* Mid minarets */}
      <rect x="128" y="8" width="6" height="36" fill="#09422c" />
      <path d="M126 9 Q131 0 136 9 Z" fill="#09422c" />
      <rect x="266" y="8" width="6" height="36" fill="#09422c" />
      <path d="M264 9 Q269 0 274 9 Z" fill="#09422c" />

      {/* Side domes */}
      <path d="M148 44 L148 29 Q162 15 176 29 L176 44 Z" fill="#09422c" />
      <path d="M224 44 L224 29 Q238 15 252 29 L252 44 Z" fill="#09422c" />

      {/* Center Grand Dome */}
      <path d="M174 44 L174 26 Q200 3 226 26 L226 44 Z" fill="#063724" />
      <line x1="200" y1="2" x2="200" y2="10" stroke="#c89e2a" strokeWidth="1.5" />
      <circle cx="200" cy="2.5" r="1.5" fill="#d4af37" />

      {/* Decorative side flourishes */}
      <path d="M18 30 Q42 26 58 30 Q42 34 18 30 Z" fill="none" stroke="#8aa899" strokeWidth="0.9" />
      <path d="M342 30 Q358 26 382 30 Q358 34 342 30 Z" fill="none" stroke="#8aa899" strokeWidth="0.9" />
    </svg>
  );
}

export function PrayerIcon({ prayer }: { prayer: PrayerKey }) {
  const color = "#f3d574";
  switch (prayer) {
    case "fazar":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 17h16" />
          <path d="M7 17a5 5 0 0 1 10 0" fill={color} fillOpacity="0.25" />
          <path d="M12 6v3M6.5 9.5l2 2M17.5 9.5l-2 2M3 14h2M19 14h2" />
        </svg>
      );
    case "zohar":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" fill={color} fillOpacity="0.3" />
          <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "asar":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 17h16" />
          <path d="M8 17a4 4 0 0 1 8 0" fill={color} fillOpacity="0.3" />
          <path d="M12 8v2.5M7 11l1.5 1.5M17 11l-1.5 1.5M4 15h2M18 15h2" />
        </svg>
      );
    case "magrib":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 16h18" />
          <path d="M7.5 16a4.5 4.5 0 0 1 9 0" fill={color} fillOpacity="0.25" />
          <path d="M6 19.5h12" strokeOpacity="0.65" />
          <path d="M12 7v2.5M7 10l1.5 1.5M17 10l-1.5 1.5" />
        </svg>
      );
    case "isha":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
          <path d="M14.5 5.5a6.5 6.5 0 1 0 4 11.5 5.5 5.5 0 0 1-4-11.5Z" fill={color} fillOpacity="0.3" />
          <path d="M17.5 7.5l.6 1.2 1.3.2-.9.9.2 1.3-1.2-.6-1.2.6.2-1.3-.9-.9 1.3-.2.6-1.2Z" fill={color} stroke="none" />
        </svg>
      );
    case "jumah":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill={color}>
          <rect x="4" y="9" width="2.2" height="11" rx="0.5" />
          <path d="M3.5 9L5.1 5.5L6.7 9Z" />
          <rect x="17.8" y="9" width="2.2" height="11" rx="0.5" />
          <path d="M17.3 9L18.9 5.5L20.5 9Z" />
          <path d="M7.5 20V14C7.5 10.5 12 7 12 7C12 7 16.5 10.5 16.5 14V20H7.5Z" />
          <circle cx="12" cy="5.5" r="1" />
        </svg>
      );
  }
}

export function ClockGlyph({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function CalendarGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v3M16 3v3" />
      <circle cx="8.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function MasjidBadgeGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M6 20V13.5C6 10.5 12 6.5 12 6.5C12 6.5 18 10.5 18 13.5V20H6Z" />
      <rect x="3" y="11" width="2" height="9" rx="0.5" />
      <rect x="19" y="11" width="2" height="9" rx="0.5" />
      <circle cx="12" cy="4.8" r="1.2" />
    </svg>
  );
}
