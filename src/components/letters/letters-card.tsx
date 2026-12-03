import Link from "next/link";
import { Mail } from "lucide-react";

export function LettersCard({ ready }: { ready: number }) {
  return (
    <Link
      href="/letters"
      className="stationery s-card relative block overflow-hidden px-5 pb-5 pt-[5.25rem] text-center"
      data-stationery="cream"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 30"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-16 w-full"
      >
        <path
          d="M0 0 L50 28 L100 0"
          fill="rgba(150,120,80,0.1)"
          stroke="rgba(150,120,80,0.45)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <span className="absolute left-1/2 top-[2.4rem] flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-rose text-cream shadow-md ring-2 ring-white/40">
        <Mail size={19} />
        {ready > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-plum px-1 text-[11px] font-medium text-cream ring-2 ring-white/60">
            {ready}
          </span>
        )}
      </span>

      <span className="block font-display text-xl">Open When Letters</span>
      <span className="mt-0.5 block text-sm opacity-70">
        {ready > 0
          ? `${ready} waiting for you to open`
          : "Write one for the right moment"}
      </span>
    </Link>
  );
}