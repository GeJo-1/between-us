"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";import { Pause, Play, X } from "lucide-react";
import { useMediaUrl } from "@/lib/chat-media";
import {
  durationLabel,
  readImage,
  readVoice,
  type LocalMessage,
} from "@/lib/chat";

function Photo({
  path,
  width,
  height,
}: {
  path: string;
  width: number | null;
  height: number | null;
}) {
  const { url, failed } = useMediaUrl(path);
  const [open, setOpen] = useState(false);
  const ratio = width && height ? width / height : 4 / 3;

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (failed) {
    return <span className="italic opacity-70">Photo unavailable</span>;
  }

  return (
    <>
      <button
        type="button"
        aria-label="Open photo"
        onClick={(event) => {
          event.stopPropagation();
          if (url) setOpen(true);
        }}
        className="relative block w-56 max-w-full overflow-hidden rounded-xl bg-black/10"
        style={{ aspectRatio: String(ratio) }}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt="Photo"
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 animate-pulse bg-black/10" />
        )}
      </button>

      {open && url && createPortal(
        <div
          role="dialog"
          aria-label="Photo"
          onClick={(event) => {
            event.stopPropagation();
            setOpen(false);
          }}
          onKeyDown={(event) => event.stopPropagation()}
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            aria-label="Close photo"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Photo"
              className="max-h-full max-w-full rounded-lg object-contain"
          />
        </div>,
        document.body
      )}
    </>
  );
}

function VoiceNote({ path, seconds }: { path: string; seconds: number }) {
  const { url, failed } = useMediaUrl(path);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  if (failed) {
    return <span className="italic opacity-70">Voice note unavailable</span>;
  }

  const fill = seconds > 0 ? Math.min(1, elapsed / seconds) : 0;
  const shown = playing || elapsed > 0 ? elapsed : seconds;

  function toggle() {
    const audio = audioRef.current;
    if (!audio || !url) return;
    if (audio.paused) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }

  return (
    <div className="flex min-w-44 items-center gap-3">
      <button
        type="button"
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        disabled={!url}
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-current/15 transition active:scale-90 disabled:opacity-50"
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="h-1.5 overflow-hidden rounded-full bg-current/25">
          <div
            className="h-full rounded-full bg-current"
            style={{ width: `${fill * 100}%` }}
          />
        </div>
        <span className="text-[11px] opacity-70">{durationLabel(shown)}</span>
      </div>

      <audio
        ref={audioRef}
        src={url ?? undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setElapsed(0);
        }}
        onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)}
      />
    </div>
  );
}

export function MediaContent({ message }: { message: LocalMessage }) {
  if (message.kind === "image") {
    const info = readImage(message.meta);
    if (!info) return <span className="italic opacity-70">Photo unavailable</span>;
    return <Photo path={info.path} width={info.width} height={info.height} />;
  }

  const info = readVoice(message.meta);
  if (!info) return <span className="italic opacity-70">Voice note unavailable</span>;
  return <VoiceNote path={info.path} seconds={info.seconds} />;
}