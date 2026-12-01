"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { useMediaUrl } from "@/lib/chat-media";

export type StorySlide = {
  key: string;
  path: string;
  caption: string | null;
  location: string | null;
  who: string;
  day: string;
};

type Props = {
  title: string;
  slides: StorySlide[];
  moments: number;
  photos: number;
};

const SLIDE_SECONDS = 5.5;

function Preload({ path }: { path: string }) {
  const { url } = useMediaUrl(path);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className="hidden" /> : null;
}

function Picture({ path }: { path: string }) {
  const { url, failed } = useMediaUrl(path);

  if (failed) {
    return (
      <p className="absolute inset-0 flex items-center justify-center text-white/70">
        Photo unavailable
      </p>
    );
  }

  if (!url) return <span className="absolute inset-0 animate-pulse bg-white/5" />;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-2xl"
      />
      <div className="absolute inset-0 flex items-center justify-center px-3 pb-44 pt-28">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt=""
          draggable={false}
          className="story-zoom max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
        />
      </div>
    </>
  );
}

export function StoryPlayer({ title, slides, moments, photos }: Props) {
  const router = useRouter();
  const total = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const ended = index >= total;
  const slide = slides[index];
  const upcoming = slides[index + 1];

  const close = useCallback(() => router.push("/album"), [router]);
  const next = useCallback(
    () => setIndex((i) => Math.min(i + 1, total)),
    [total]
  );
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") prev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, next, prev]);

  function tap(event: React.MouseEvent<HTMLDivElement>) {
    if (ended) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX - rect.left < rect.width / 3) prev();
    else next();
  }

  const round =
    "flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition active:scale-90";

  return (
    <div
      role="dialog"
      aria-label={`${title} story`}
      onClick={tap}
      className="fixed inset-0 z-100 select-none overflow-hidden bg-[#120a16] text-white"
    >
      {!ended && slide && <Picture key={`pic-${slide.key}`} path={slide.path} />}
      {!ended && upcoming && <Preload path={upcoming.path} />}

      <div className="absolute inset-x-0 top-0 z-10 bg-linear-to-b from-black/60 to-transparent px-4 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1">
          {slides.map((s, i) => (
            <span
              key={s.key}
              className="h-0.75 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              {i < index && <span className="block h-full w-full bg-white" />}
              {i === index && !ended && (
                <span
                  className="story-fill block h-full w-full bg-white"
                  style={{
                    animationDuration: `${SLIDE_SECONDS}s`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                  onAnimationEnd={next}
                />
              )}
            </span>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="font-display text-lg">{title}</p>
          <div className="flex items-center gap-2">
            {!ended && (
              <button
                type="button"
                aria-label={paused ? "Resume" : "Pause"}
                onClick={(event) => {
                  event.stopPropagation();
                  setPaused((p) => !p);
                }}
                className={round}
              >
                {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
              </button>
            )}
            <button
              type="button"
              aria-label="Close story"
              onClick={(event) => {
                event.stopPropagation();
                close();
              }}
              className={round}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      {!ended && slide && (
        <div
          key={`cap-${slide.key}`}
          className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/80 to-transparent px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-20"
        >
          {slide.caption && (
            <p className="whitespace-pre-wrap wrap-break-word font-hand text-3xl leading-snug">
              {slide.caption}
            </p>
          )}
          <p className="mt-2 text-xs text-white/70">
            {slide.who} · {slide.day}
            {slide.location ? ` · ${slide.location}` : ""}
          </p>
        </div>
      )}

      {ended && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center px-8 text-center"
          style={{
            background:
              "radial-gradient(60% 40% at 50% 40%, rgba(196,104,123,0.45), transparent 70%)",
          }}
        >
          <p className="text-xs uppercase tracking-[0.22em] text-white/60">
            {title}
          </p>
          <p className="mt-3 font-display text-4xl leading-tight">
            You shared {moments} {moments === 1 ? "moment" : "moments"}
          </p>
          <p className="mt-2 text-white/70">
            {photos} {photos === 1 ? "photo" : "photos"} to remember.
          </p>
          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIndex(0);
              }}
              className="flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-2.5 text-sm backdrop-blur"
            >
              <RotateCcw size={15} />
              Watch again
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                close();
              }}
              className="chip-on rounded-full px-5 py-2.5 text-sm font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}