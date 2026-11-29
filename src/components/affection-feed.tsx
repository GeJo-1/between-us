import { AFFECTIONS } from "@/lib/affection";
import { AffectionIcon } from "@/components/affection-icon";

export type FeedItem = { id: string; kind: string; ago: string };

export function AffectionFeed({
  partnerName,
  items,
}: {
  partnerName: string;
  items: FeedItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section className="paper p-5">
      <h2 className="font-display text-xl text-plum">From {partnerName}</h2>
      <ul className="mt-4 flex flex-col gap-3.5">
        {items.map((item) => {
          const info = AFFECTIONS.find((entry) => entry.key === item.kind);
          if (!info) return null;
          return (
            <li key={item.id} className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-plum"
                style={{ backgroundColor: `${info.tone}55` }}
              >
                <AffectionIcon kind={item.kind} size={20} />
              </span>
              <p className="min-w-0 flex-1 text-sm text-ink">
                {partnerName} {info.fromThem}
              </p>
              <span className="shrink-0 text-xs text-muted">{item.ago}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}