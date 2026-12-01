"use client";

import Link from "next/link";
import { Images, Star } from "lucide-react";
import { useMediaUrl } from "@/lib/chat-media";

type Props = {
  id: string;
  path: string;
  count: number;
  ratio: number;
  caption: string | null;
  tint: string | null;
  tilt: number;
  tape: boolean;
  index: number;
  featured?: boolean;
};

export function AlbumCard({
  id,
  path,
  count,
  ratio,
  caption,
  tint,
  tilt,
  tape,
  index,
  featured = false,
}: Props) {
  const { url, failed } = useMediaUrl(path);

  const style: Record<string, string | number> = {
    "--tilt": `${tilt}deg`,
    "--tape": `${tilt * -3}deg`,
    "--i": index,
  };
  if (tint) style["--glow"] = tint;

  return (
    <Link
      href={`/album/${id}`}
      aria-label="Open post"
      className="album-card"
      style={style as React.CSSProperties}
    >
      {tape && <span aria-hidden="true" className="album-tape" />}

      <span
        className="album-photo relative block overflow-hidden rounded-[0.7rem] bg-black/10"
        style={{ aspectRatio: String(ratio) }}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : failed ? null : (
          <span className="absolute inset-0 animate-pulse bg-black/10" />
        )}

        {featured && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-rose px-2.5 py-1 text-[11px] font-medium text-cream shadow">
            <Star size={12} fill="currentColor" />
            Photo of the month
          </span>
        )}

        {count > 1 && (
          <span className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/45 px-1.5 py-0.5 text-[10px] text-white">
            <Images size={11} />
            {count}
          </span>
        )}
      </span>

      {caption && (
        <span
          className={`line-clamp-2 block wrap-break-word px-1.5 pb-1 pt-2 font-hand leading-tight text-ink ${
            featured ? "text-2xl" : "text-lg"
          }`}
        >
          {caption}
        </span>
      )}
    </Link>
  );
}