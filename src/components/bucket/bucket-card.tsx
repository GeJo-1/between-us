import Link from "next/link";
import { ChevronRight } from "lucide-react";

function Ring({ percent }: { percent: number }) {
  const r = 32;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative h-20 w-20">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--rose)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(c * percent) / 100} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-lg text-plum">
        {percent}%
      </span>
    </div>
  );
}

export function BucketCard({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const left = total - done;

  return (
    <Link href="/bucket" className="ticket-wrap">
      <div className="card-ticket">
        <div className="ticket-stub flex shrink-0 items-center justify-center py-5">
          <Ring percent={percent} />
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2 p-5">
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] uppercase tracking-[0.18em] text-muted">
              Still to come
            </span>
            <span className="block font-display text-xl text-plum">Bucket List</span>
            <span className="block text-sm text-muted">
              {total === 0
                ? "Add the first thing"
                : `${done} of ${total} done · ${left} to go`}
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-muted" />
        </div>
      </div>
    </Link>
  );
}