"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  audioFormat,
  compressImage,
  pickRecorderMime,
  removeMedia,
  uploadMedia,
} from "@/lib/chat-media";
import { durationLabel, MESSAGE_COLUMNS, type Message } from "@/lib/chat";

const MAX_SECONDS = 120;

type Props = {
  meId: string;
  replyToId: string | null;
  disabled?: boolean;
  onSent: (message: Message) => void;
};

export function MediaActions({
  meId,
  replyToId,
  disabled = false,
  onSent,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const startedAt = useRef(0);
  const discard = useRef(false);

  const latest = useRef({ meId, replyToId, onSent });
  useEffect(() => {
    latest.current = { meId, replyToId, onSent };
  });

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(id);
  }, [error]);

  useEffect(() => {
    return () => {
      clearInterval(timer.current);
      discard.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function post(
    kind: "image" | "voice",
    meta: Record<string, unknown>,
    path: string
  ) {
    const { meId, replyToId, onSent } = latest.current;
    const { data, error } = await createClient()
      .from("messages")
      .insert({
        sender_id: meId,
        kind,
        body: null,
        meta,
        reply_to: replyToId,
      })
      .select(MESSAGE_COLUMNS)
      .single();

    if (error || !data) {
      await removeMedia(path);
      throw new Error("Couldn't send that. Try again.");
    }

    onSent(data as unknown as Message);
  }

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setBusy(true);
    try {
      const photo = await compressImage(file);
      const path = await uploadMedia(photo.blob, meId, "jpg", "image/jpeg");
      await post("image", { path, width: photo.width, height: photo.height }, path);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't send that photo."
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendRecording(mime: string, length: number) {
    setBusy(true);
    try {
      const format = audioFormat(mime);
      const blob = new Blob(chunks.current, { type: format.type });
      if (blob.size === 0) throw new Error("Nothing was recorded.");
      const path = await uploadMedia(blob, meId, format.ext, format.type);
      await post("voice", { path, seconds: length }, path);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't send that voice note."
      );
    } finally {
      setBusy(false);
    }
  }

  async function startRecording() {
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice notes aren't supported in this browser.");
      return;
    }

    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickRecorderMime();
      const rec = new MediaRecorder(media, mime ? { mimeType: mime } : undefined);

      stream.current = media;
      recorder.current = rec;
      chunks.current = [];
      discard.current = false;

      rec.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };

      rec.onstop = () => {
        clearInterval(timer.current);
        media.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (discard.current) return;
        const length = Math.max(
          1,
          Math.round((Date.now() - startedAt.current) / 1000)
        );
        void sendRecording(rec.mimeType || mime, length);
      };

      startedAt.current = Date.now();
      setSeconds(0);
      setRecording(true);
      rec.start();

      timer.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_SECONDS) stopRecording(false);
      }, 250);
    } catch {
      setError("Couldn't use the microphone. Check that it's allowed for this site.");
    }
  }

  function stopRecording(cancel: boolean) {
    discard.current = cancel;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  const buttonClass =
    "well flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-plum transition active:scale-90 disabled:opacity-50";

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />

      <button
        type="button"
        aria-label="Send a photo"
        disabled={disabled || busy || recording}
        onClick={() => fileRef.current?.click()}
        className={buttonClass}
      >
        <ImagePlus size={19} />
      </button>

      <button
        type="button"
        aria-label="Record a voice note"
        disabled={disabled || busy || recording}
        onClick={() => void startRecording()}
        className={buttonClass}
      >
        <Mic size={19} />
      </button>

      {busy && (
        <span role="status" className="text-xs text-muted">
          Sending...
        </span>
      )}

      {recording && (
        <div className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md">
          <div className="paper flex items-center gap-3 rounded-b-none! rounded-t-3xl! px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <button
              type="button"
              aria-label="Cancel recording"
              onClick={() => stopRecording(true)}
              className="well flex h-10 w-10 items-center justify-center rounded-full text-plum"
            >
              <X size={18} />
            </button>

            <div className="flex flex-1 items-center justify-center gap-2.5">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose" />
              <span className="font-display text-xl text-plum">
                {durationLabel(seconds)}
              </span>
              <span className="text-xs text-muted">
                / {durationLabel(MAX_SECONDS)}
              </span>
            </div>

            <button
              type="button"
              aria-label="Send voice note"
              onClick={() => stopRecording(false)}
              className="chip-on flex h-10 w-10 items-center justify-center rounded-full"
            >
              <Send size={17} />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="fixed inset-x-0 bottom-28 z-50 mx-auto w-fit max-w-[90%] rounded-full bg-plum-deep px-4 py-2 text-center text-sm text-cream"
        >
          {error}
        </p>
      )}
    </>
  );
}