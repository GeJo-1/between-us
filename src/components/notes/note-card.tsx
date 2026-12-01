import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { noteCategoryLabel } from "@/lib/our-notes";

type Props = {
  id: string;
  title: string | null;
  body: string;
  stationery: string;
  category: string | null;
  meta: string;
  unread: boolean;
  hasPhoto: boolean;
  index: number;
};

export function NoteCard({
  id,
  title,
  body,
  stationery,
  category,
  meta,
  unread,
  hasPhoto,
  index,
}: Props) {
  const label = noteCategoryLabel(category);

  return (
    <Link
      href={`/notes/${id}`}
      className="stationery s-card p-4"
      data-stationery={stationery}
      style={{ "--i": index } as React.CSSProperties}
    >
      {unread && (
        <span
          aria-label="Unread"
          className="absolute right-3 top-3 h-3 w-3 rounded-full bg-rose ring-2 ring-white/60"
        />
      )}

      <p className="pr-5 font-display text-xl leading-tight">
        {title || "A note"}
      </p>

      <p className="mt-1.5 line-clamp-2 wrap-break-word font-hand text-xl leading-snug opacity-90">
        {body}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs opacity-65">
        <span>{meta}</span>
        {label && <span>· {label}</span>}
        {hasPhoto && (
          <span className="flex items-center gap-1">
            · <ImageIcon size={12} /> Photo
          </span>
        )}
      </div>
    </Link>
  );
}