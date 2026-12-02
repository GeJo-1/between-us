import { slipColor } from "@/lib/jar";

const SPOTS = [
  [56, 160, -12], [96, 162, 10], [76, 150, 4], [50, 142, 14],
  [104, 144, -8], [78, 132, -14], [58, 124, 8], [100, 126, 12],
  [80, 114, -4], [54, 106, -10], [102, 108, 6], [78, 96, 10],
  [60, 88, -6], [98, 90, -12],
] as const;

export function JarGraphic({ colors }: { colors: number[] }) {
  const shown = Math.min(colors.length, SPOTS.length);

  return (
    <svg
      viewBox="0 0 160 190"
      className="mx-auto h-44 w-40 text-canvas"
      role="img"
      aria-label={`A jar with ${colors.length} slips`}
    >
      <defs>
        <clipPath id="jar-inside">
          <path d="M32 54h96q8 0 8 8v96q0 20-20 20H44q-20 0-20-20V62q0-8 8-8z" />
        </clipPath>
      </defs>

      <ellipse cx="80" cy="182" rx="56" ry="6" fill="#000" opacity="0.22" />

      <path
        d="M32 54h96q8 0 8 8v96q0 20-20 20H44q-20 0-20-20V62q0-8 8-8z"
        fill="currentColor"
        fillOpacity="0.08"
      />

      <g clipPath="url(#jar-inside)">
        {SPOTS.slice(0, shown).map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect
              x="-18"
              y="-10"
              width="36"
              height="20"
              rx="3"
              fill={slipColor(colors[i])}
              stroke="rgba(0,0,0,0.18)"
              strokeWidth="0.8"
            />
            <path
              d="M-11 -3h22M-11 2h14"
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>

      <path
        d="M32 54h96q8 0 8 8v96q0 20-20 20H44q-20 0-20-20V62q0-8 8-8z"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.75"
        strokeWidth="2.5"
      />
      <rect
        x="34"
        y="28"
        width="92"
        height="22"
        rx="7"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeOpacity="0.75"
        strokeWidth="2.5"
      />
      <path
        d="M40 70v72"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M40 150v4"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}