"use client";

import { useId, type ReactNode } from "react";

const ink = "#4a1f3d";

const line = {
  stroke: ink,
  strokeWidth: 2.6,
  strokeLinecap: "round" as const,
  fill: "none",
};

type Face = { from: string; to: string; features: ReactNode };

const FACES: Record<string, Face> = {
  happy: {
    from: "#ffe3a3",
    to: "#f4a95a",
    features: (
      <>
        <path d="M14 21 q3.5 -5 7 0" {...line} />
        <path d="M27 21 q3.5 -5 7 0" {...line} />
        <path d="M15 29 q9 10 18 0" {...line} />
      </>
    ),
  },
  good: {
    from: "#fbe8b4",
    to: "#eec27c",
    features: (
      <>
        <circle cx="17" cy="21" r="2.2" fill={ink} />
        <circle cx="31" cy="21" r="2.2" fill={ink} />
        <path d="M17 29 q7 6 14 0" {...line} />
      </>
    ),
  },
  okay: {
    from: "#f1e8da",
    to: "#d3c0a3",
    features: (
      <>
        <circle cx="17" cy="21" r="2.2" fill={ink} />
        <circle cx="31" cy="21" r="2.2" fill={ink} />
        <path d="M18 31 h12" {...line} />
      </>
    ),
  },
  tired: {
    from: "#e6dffa",
    to: "#b3a2dc",
    features: (
      <>
        <path d="M13.5 22 q3.5 3 7 0" {...line} />
        <path d="M27.5 22 q3.5 3 7 0" {...line} />
        <path d="M20 32 q4 -2.5 8 0" {...line} />
        <path d="M35 9 h5 l-5 6 h5" {...line} strokeWidth={1.8} />
      </>
    ),
  },
  stressed: {
    from: "#fcc7b6",
    to: "#e9806a",
    features: (
      <>
        <path d="M13 16 l7 2.5" {...line} strokeWidth={2.2} />
        <path d="M35 16 l-7 2.5" {...line} strokeWidth={2.2} />
        <circle cx="17" cy="23" r="2.2" fill={ink} />
        <circle cx="31" cy="23" r="2.2" fill={ink} />
        <path d="M16 32 q2.5 -3 5 0 t5 0 t5 0" {...line} />
        <path d="M38 12 q-3 5 0 7 q3 -2 0 -7z" fill="#fff" fillOpacity="0.75" />
      </>
    ),
  },
  overwhelmed: {
    from: "#d9e1f2",
    to: "#9bacd0",
    features: (
      <>
        <circle cx="17" cy="21" r="4" {...line} strokeWidth={2} />
        <circle cx="17" cy="21" r="1.1" fill={ink} />
        <circle cx="31" cy="21" r="4" {...line} strokeWidth={2} />
        <circle cx="31" cy="21" r="1.1" fill={ink} />
        <path d="M16 32 q2.5 -3 5 0 t5 0 t5 0" {...line} />
      </>
    ),
  },
  sad: {
    from: "#cbe0f6",
    to: "#80a8dc",
    features: (
      <>
        <path d="M13 19 l7 -3" {...line} strokeWidth={2.2} />
        <path d="M35 19 l-7 -3" {...line} strokeWidth={2.2} />
        <circle cx="17" cy="23" r="2.2" fill={ink} />
        <circle cx="31" cy="23" r="2.2" fill={ink} />
        <path d="M17 34 q7 -6 14 0" {...line} />
        <path d="M15 28 q-2.5 4 0 6 q2.5 -2 0 -6z" fill="#fff" fillOpacity="0.85" />
      </>
    ),
  },
  excited: {
    from: "#ffc2c9",
    to: "#f27c97",
    features: (
      <>
        <circle cx="17" cy="21" r="3" fill={ink} />
        <circle cx="18" cy="20" r="1" fill="#fff" />
        <circle cx="31" cy="21" r="3" fill={ink} />
        <circle cx="32" cy="20" r="1" fill="#fff" />
        <path d="M15 28 q9 13 18 0z" fill={ink} />
        <path d="M20 34 q4 3 8 0 q-4 -3 -8 0" fill="#e8798f" />
        <path
          d="M36 7 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z"
          fill="#fff"
          fillOpacity="0.9"
        />
      </>
    ),
  },
  grateful: {
    from: "#fde0e5",
    to: "#ee94a8",
    features: (
      <>
        <path d="M14 21 q3.5 -4 7 0" {...line} />
        <path d="M27 21 q3.5 -4 7 0" {...line} />
        <ellipse cx="13" cy="28" rx="3.4" ry="2.2" fill="#e0607a" fillOpacity="0.35" />
        <ellipse cx="35" cy="28" rx="3.4" ry="2.2" fill="#e0607a" fillOpacity="0.35" />
        <path d="M19 30 q5 5 10 0" {...line} />
      </>
    ),
  },
};

export function moodTone(mood: string) {
  return FACES[mood]?.to ?? "#ffffff";
}

export function MoodFace({
  mood,
  size = 48,
  className,
}: {
  mood: string | null;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const face = mood ? FACES[mood] : null;
  if (mood && !face) return null;

  const glass = !face;
  const from = face?.from ?? "#ffffff";
  const to = face?.to ?? "#e9dcf0";

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={`${uid}-body`} cx="0.36" cy="0.3" r="0.85" fx="0.32" fy="0.24">
                    <stop
            offset="0"
            stopColor={from}
            style={glass ? { stopColor: "var(--glass-tint)" } : undefined}
            stopOpacity={glass ? 0.45 : 1}
          />
          <stop
            offset="1"
            stopColor={to}
            style={glass ? { stopColor: "var(--glass-tint)" } : undefined}
            stopOpacity={glass ? 0.12 : 1}
          />
        </radialGradient>
        <radialGradient id={`${uid}-shade`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.62" stopColor="#2a0f24" stopOpacity="0" />
          <stop offset="1" stopColor="#2a0f24" stopOpacity={glass ? 0.25 : 0.34} />
        </radialGradient>
        <linearGradient id={`${uid}-spec`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="24" cy="24" r="22" fill={`url(#${uid}-body)`} />
      <circle cx="24" cy="24" r="22" fill={`url(#${uid}-shade)`} />
      <ellipse
        cx="30"
        cy="39"
        rx="7"
        ry="3.2"
        fill="#fff"
        fillOpacity="0.2"
        transform="rotate(-20 30 39)"
      />

      {face && (
        <g style={{ filter: "drop-shadow(0 1px 0 rgba(255,255,255,0.45))" }}>
          {face.features}
        </g>
      )}

      <ellipse
        cx="16"
        cy="11"
        rx="8"
        ry="4.2"
        fill={`url(#${uid}-spec)`}
        transform="rotate(-32 16 11)"
      />
      <circle cx="11.5" cy="16.5" r="1.3" fill="#fff" fillOpacity="0.75" />

      {glass && (
        <circle
          cx="24"
          cy="24"
          r="21.5"
          fill="none"
          style={{ stroke: "var(--glass-tint)" }}
          strokeOpacity="0.5"
          strokeWidth="1"
        />
      )}
    </svg>
  );
}