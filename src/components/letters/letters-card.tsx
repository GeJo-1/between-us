import Link from "next/link";
import { ChevronRight, Mail } from "lucide-react";

export function LettersCard({ ready }: { ready: number }) {
  return (
    <Link
      href="/letters"
      className="paper flex items-center gap-4 p-5 transition active:scale-[0.98]"
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blush text-plum">
        <Mail size={22} />
        {ready > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[11px] font-medium text-cream ring-2 ring-white/60">
            {ready}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl text-plum">
          Open When Letters
        </span>
        <span className="block text-sm text-muted">
          {ready > 0
            ? `${ready} waiting for you to open`
            : "Write one for the right moment"}
        </span>
      </span>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );
}