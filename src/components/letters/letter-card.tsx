import Link from "next/link";
import { Lock, Mail, MailOpen, PenLine } from "lucide-react";

type Kind = "ready" | "locked" | "opened" | "waiting" | "draft";

const ICONS = {
  ready: Mail,
  locked: Lock,
  opened: MailOpen,
  waiting: Mail,
  draft: PenLine,
} as const;

export function LetterCard({
  id,
  title,
  stationery,
  status,
  kind,
  index,
}: {
  id: string;
  title: string;
  stationery: string;
  status: string;
  kind: Kind;
  index: number;
}) {
  const Icon = ICONS[kind];

  return (
    <Link
      href={kind === "draft" ? `/letters/new?edit=${id}` : `/letters/${id}`}
      className="stationery s-card flex items-center gap-4 p-4"
      data-stationery={stationery}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black/10">
        <Icon size={22} />
        {kind === "ready" && (
          <span
            aria-label="Ready to open"
            className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-rose ring-2 ring-white/60"
          />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block wrap-break-word font-display text-xl leading-tight">
          {title}
        </span>
        <span className="mt-1 block text-xs opacity-65">{status}</span>
      </span>
    </Link>
  );
}