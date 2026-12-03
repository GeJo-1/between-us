import Link from "next/link";
import { ChevronRight, ListChecks } from "lucide-react";

export function BucketCard({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <Link
      href="/bucket"
      className="paper flex items-center gap-4 p-5 transition active:scale-[0.98]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blush text-plum">
        <ListChecks size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl text-plum">Bucket List</span>
        <span className="block text-sm text-muted">
          {total === 0 ? "Add the first thing" : `${done} of ${total} done`}
        </span>
        {total > 0 && (
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line">
            <span
              className="block h-full rounded-full bg-rose"
              style={{ width: `${percent}%` }}
            />
          </span>
        )}
      </span>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );
}