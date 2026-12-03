import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { slipColor } from "@/lib/jar";

const SPOTS = [
  [17, 58, -8],
  [33, 59, 7],
  [25, 52, 2],
  [37, 47, -9],
  [16, 46, 9],
  [29, 42, -5],
] as const;

function MiniJar({ count }: { count: number }) {
  const shown = Math.min(count, SPOTS.length);

  return (
    <svg viewBox="0 0 54 70" className="h-[4.5rem] w-14 shrink-0 text-plum" aria-hidden="true">
      <defs>
        <clipPath id="mini-jar">
          <path d="M9 20h36q4 0 4 4v38q0 7-7 7H12q-7 0-7-7V24q0-4 4-4z" />
        </clipPath>
      </defs>
      <g clipPath="url(#mini-jar)">
        {SPOTS.slice(0, shown).map(([x, y, r], i) => (
          <rect
            key={i}
            x={-9}
            y={-5}
            width={18}
            height={10}
            rx={1.5}
            fill={slipColor(i)}
            stroke="rgba(0,0,0,0.2)"
            strokeWidth={0.6}
            transform={`translate(${x} ${y}) rotate(${r})`}
          />
        ))}
      </g>
      <path
        d="M9 20h36q4 0 4 4v38q0 7-7 7H12q-7 0-7-7V24q0-4 4-4z"
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect
        x="11"
        y="10"
        width="32"
        height="9"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export function JarCard({ count }: { count: number }) {
  return (
    <Link
      href="/jar"
      className="card-label items-center gap-4 p-5 transition active:scale-[0.98]"
    >
      <MiniJar count={count} />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] uppercase tracking-[0.18em] text-muted">
          Kept for later
        </span>
        <span className="block font-display text-xl text-plum">
          Appreciation Jar
        </span>
        <span className="block text-sm text-muted">
          {count === 0
            ? "Drop in the first slip"
            : `${count} ${count === 1 ? "slip" : "slips"} to revisit`}
        </span>
      </span>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );
}