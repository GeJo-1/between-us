"use client";

import Link from "next/link";
import { History } from "lucide-react";
import { useMediaUrl } from "@/lib/chat-media";

type Props = {
  id: string;
  path: string;
  label: string;
  caption: string | null;
  when: string;
};

export function LookBack({ id, path, label, caption, when }: Props) {
  const { url } = useMediaUrl(path);

  return (
    <Link
      href={`/album/${id}`}
      aria-label="Open this memory"
      className="album-card mt-5"
      style={{ "--tilt": "-0.8deg", "--i": 0 } as React.CSSProperties}
    >
      <span className="flex items-center gap-4 p-1.5">
        <span className="album-photo relative block h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-black/10">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="absolute inset-0 animate-pulse bg-black/10" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-muted">
            <History size={12} />
            {label}
          </span>
          <span className="mt-1 line-clamp-2 block wrap-break-word font-hand text-xl leading-tight text-ink">
            {caption ?? "A little moment"}
          </span>
          <span className="mt-0.5 block text-xs text-muted">{when}</span>
        </span>
      </span>
    </Link>
  );
}