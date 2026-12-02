import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function JarCard({ count }: { count: number }) {
  return (
    <Link
      href="/jar"
      className="paper flex items-center gap-4 p-5 transition active:scale-[0.98]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blush text-xl">
        🫙
      </span>
      <span className="min-w-0 flex-1">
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