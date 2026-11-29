"use client";

import { useId, type ReactNode } from "react";
import { motion } from "motion/react";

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
    from: "#ffd98a",
    to: "#f7b267",
    features: (
      <>
        <path d="M14 21 q3.5 -5 7 0" {...line} />
        <path d="M27 21 q3.5 -5 7 0" {...line} />
        <path d="M15 29 q9 10 18 0" {...line} />
      </>
    ),
  },
  good: {
    from: "#f8e0a0",
    to: "#f0c987",
    features: (
      <>
        <circle cx="17" cy="21" r="2.2" fill={ink} />
        <circle cx="31" cy="21" r="2.2" fill={ink} />
        <path d="M17 29 q7 6 14 0" {...line} />
      </>
    ),
  },
  okay: {
    from: "#eadfce",
    to: "#d9c9b0",
    features: (
      <>
        <circle cx="17" cy="21" r="2.2" fill={ink} />
        <circle cx="31" cy="21" r="2.2" fill={ink} />
        <path d="M18 31 h12" {...line} />
      </>
    ),
  },
  tired: {
    from: "#dcd3f0",
    to: "#bfb0e0",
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
    from: "#f9b8a4",
    to: "#ee8f7a",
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
    from: "#cdd6ea",
    to: "#a9b7d6",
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
    from: "#bcd5f0",
    to: "#8fb4e0",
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
    from: "#ffb0b8",
    to: "#f58aa0",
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
    from: "#fbd0d6",
    to: "#f2a3b3",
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

export function MoodFace({
  mood,
  size = 48,
  className,
}: {
  mood: string;
  size?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const face = FACES[mood];
  if (!face) return null;

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={face.from} />
          <stop offset="1" stopColor={face.to} />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${id})`} />
      <ellipse cx="17" cy="11" rx="9" ry="4.5" fill="#fff" fillOpacity="0.25" />
      {face.features}
    </svg>
  );
}

export function MoodFaceFloat({
  mood,
  size = 64,
}: {
  mood: string;
  size?: number;
}) {
  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0, rotate: -12 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.25 }}
    >
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <MoodFace
          mood={mood}
          size={size}
          className="drop-shadow-[0_6px_10px_rgba(74,31,61,0.18)]"
        />
      </motion.div>
    </motion.div>
  );
}