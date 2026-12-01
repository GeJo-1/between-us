"use client";

import { useMediaUrl } from "@/lib/chat-media";

const SPOTS = [
  { left: "0rem", top: "1.1rem", rotate: -9, size: "3.9rem" },
  { left: "3.2rem", top: "0rem", rotate: 6, size: "4.3rem" },
  { left: "5.4rem", top: "2.2rem", rotate: -3, size: "3.6rem" },
];

function Piece({ path, index }: { path: string; index: number }) {
  const { url } = useMediaUrl(path);
  const spot = SPOTS[index];

  return (
    <span
      className="album-stack-photo"
      style={{
        left: spot.left,
        top: spot.top,
        width: spot.size,
        height: spot.size,
        transform: `rotate(${spot.rotate}deg)`,
        zIndex: index + 1,
      }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" draggable={false} className="h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 animate-pulse bg-black/10" />
      )}
    </span>
  );
}

export function AlbumStack({ paths }: { paths: string[] }) {
  if (paths.length === 0) return null;

  return (
    <div aria-hidden="true" className="relative h-[6.2rem] w-[9.2rem] shrink-0">
      {paths.slice(0, 3).map((path, i) => (
        <Piece key={path} path={path} index={i} />
      ))}
    </div>
  );
}