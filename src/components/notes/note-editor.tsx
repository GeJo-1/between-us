"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CornerUpLeft,
  ImagePlus,
  Lock,
  Send,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  compressImage,
  removeMedia,
  uploadMedia,
  useMediaUrl,
} from "@/lib/chat-media";
import {
  NOTE_BODY_MAX,
  NOTE_CATEGORIES,
  NOTE_TITLE_MAX,
  STATIONERY,
} from "@/lib/our-notes";

type Initial = {
  id: string;
  audience: "partner" | "private";
  title: string | null;
  body: string;
  stationery: string;
  category: string | null;
  photoPath: string | null;
  availableAt: string | null;
  isScheduled: boolean;
};

type Props = {
  partnerName: string;
  today: string;
  tomorrow: string;
  initial?: Initial;
  replyTo?: { id: string; label: string } | null;
  startPrivate?: boolean;
};

const field =
  "w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

function SavedPhoto({ path }: { path: string }) {
  const { url } = useMediaUrl(path);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-full w-full object-cover" />
  ) : (
    <span className="absolute inset-0 animate-pulse bg-black/10" />
  );
}

export function NoteEditor({
  partnerName,
  today,
  tomorrow,
  initial,
  replyTo,
  startPrivate = false,
}: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [audience, setAudience] = useState<"partner" | "private">(
    initial?.audience ?? (startPrivate ? "private" : "partner")
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [stationery, setStationery] = useState(initial?.stationery ?? "cream");
  const [category, setCategory] = useState<string | null>(
    initial?.category ?? null
  );
  const [photoPath, setPhotoPath] = useState<string | null>(
    initial?.photoPath ?? null
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [when, setWhen] = useState<"now" | "later">(
    initial?.isScheduled ? "later" : "now"
  );
  const [date, setDate] = useState(
    initial?.isScheduled && initial.availableAt
      ? initial.availableAt.slice(0, 10)
      : tomorrow
  );
  const [time, setTime] = useState(
    initial?.isScheduled && initial.availableAt
      ? initial.availableAt.slice(11, 16)
      : "06:00"
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locked = Boolean(initial);
  const isPrivate = audience === "private";

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setPhotoFile(file);
    setPhotoPath(null);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPath(null);
    setPreviewUrl(null);
  }

  async function submit(mode: "send" | "draft") {
    if (busy) return;

    const text = body.trim();
    if (!text) {
      setError("Write something first.");
      return;
    }

    let availableAt: string | null = null;
    if (mode === "send") {
      if (isPrivate || when === "now") {
        availableAt = new Date().toISOString();
      } else {
        const iso = `${date}T${time}:00Z`;
        const ms = Date.parse(iso);
        if (!date || !time || Number.isNaN(ms) || ms <= Date.now() + 60_000) {
          setError("Pick a time in the future.");
          return;
        }
        availableAt = new Date(ms).toISOString();
      }
    }

    setBusy(true);
    setError(null);

    const supabase = createClient();
    let uploaded: string | null = null;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      if (photoFile) {
        const shrunk = await compressImage(photoFile);
        uploaded = await uploadMedia(shrunk.blob, user.id, "jpg", "image/jpeg");
      }

      const finalPhoto = uploaded ?? photoPath;
      const content = {
        title: title.trim() || null,
        body: text,
        stationery,
        category,
        photo_path: finalPhoto,
        available_at: availableAt,
      };

      if (initial) {
        const { error: failed } = await supabase
          .from("notes")
          .update(content)
          .eq("id", initial.id);
        if (failed) throw new Error("Couldn't save that. It may already be delivered.");

        if (initial.photoPath && initial.photoPath !== finalPhoto) {
          await removeMedia(initial.photoPath);
        }
      } else {
        const { error: failed } = await supabase.from("notes").insert({
          ...content,
          audience,
          reply_to: replyTo?.id ?? null,
        });
        if (failed) throw new Error("Couldn't save that. Try again in a moment.");
      }

      const tab = isPrivate ? "notebook" : mode === "draft" ? "drafts" : "sent";
      router.push(`/notes?tab=${tab}`);
      router.refresh();
    } catch (caught) {
      if (uploaded) await removeMedia(uploaded);
      setError(
        caught instanceof Error ? caught.message : "Something went wrong."
      );
      setBusy(false);
    }
  }

  const sendLabel = isPrivate
    ? "Save"
    : when === "later"
      ? "Schedule"
      : "Send";

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-40 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href="/notes"
        className="inline-flex items-center gap-1.5 text-sm text-canvas/75"
      >
        <ArrowLeft size={16} />
        Notes
      </Link>

      <h1 className="mt-3 font-display text-3xl leading-tight text-canvas">
        {initial ? "Edit note" : "Write a note"}
      </h1>

      {replyTo && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-canvas/70">
          <CornerUpLeft size={14} />
          Replying to “{replyTo.label}”
        </p>
      )}

      {!locked && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAudience("partner")}
            className={`flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm transition active:scale-95 ${
              !isPrivate
                ? "chip-on font-medium"
                : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
            }`}
          >
            <Send size={14} />
            For {partnerName}
          </button>
          <button
            type="button"
            onClick={() => setAudience("private")}
            className={`flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm transition active:scale-95 ${
              isPrivate
                ? "chip-on font-medium"
                : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
            }`}
          >
            <Lock size={14} />
            Just for me
          </button>
        </div>
      )}

      <div
        className="stationery mt-5 p-5"
        data-stationery={stationery}
      >
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={NOTE_TITLE_MAX}
          placeholder="Title (optional)"
          className="w-full bg-transparent font-display text-2xl outline-none placeholder:opacity-45"
        />

        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={NOTE_BODY_MAX}
          rows={8}
          placeholder={
            isPrivate
              ? "Write it down. Only you can see this."
              : `Something for ${partnerName}...`
          }
          className="s-lines mt-4 w-full resize-none bg-transparent font-hand text-2xl leading-8 outline-none placeholder:opacity-45"
        />

        {(photoPath || previewUrl) && (
          <div className="relative mt-3 aspect-4/3 overflow-hidden rounded-xl bg-black/10">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              photoPath && <SavedPhoto path={photoPath} />
            )}
            <button
              type="button"
              aria-label="Remove photo"
              onClick={removePhoto}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between text-xs opacity-60">
          <span>
            {body.length}/{NOTE_BODY_MAX}
          </span>
        </div>
      </div>

      <section className="paper mt-4 p-5">
        <p className="text-xs text-muted">Stationery</p>
        <div className="mt-2 flex gap-2.5">
          {STATIONERY.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-label={s.label}
              aria-pressed={stationery === s.key}
              onClick={() => setStationery(s.key)}
              className="flex flex-col items-center gap-1.5 text-[11px] text-muted"
            >
              <span
                className={`stationery s-mini block h-12 w-10 rounded-lg ${
                  stationery === s.key ? "ring-2 ring-rose ring-offset-2 ring-offset-transparent" : ""
                }`}
                data-stationery={s.key}
              />
              {s.label}
            </button>
          ))}
        </div>

        <p className="mt-5 text-xs text-muted">Category</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {NOTE_CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory((cur) => (cur === c.key ? null : c.key))}
              className={`rounded-full px-3 py-1.5 text-xs ${
                category === c.key ? "chip-on font-medium" : "well text-plum"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="well mt-5 flex items-center gap-2 rounded-full px-4 py-2 text-sm text-plum transition active:scale-95"
        >
          <ImagePlus size={16} />
          {photoPath || photoFile ? "Change photo" : "Add a photo"}
        </button>

        {!isPrivate && (
          <>
            <p className="mt-5 text-xs text-muted">
              When should {partnerName} get it?
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["now", "later"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setWhen(option)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    when === option ? "chip-on font-medium" : "well text-plum"
                  }`}
                >
                  {option === "now" ? "Right away" : "Schedule it"}
                </button>
              ))}
            </div>

            {when === "later" && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={date}
                    min={today}
                    onChange={(event) => setDate(event.target.value)}
                    className={`${field} min-w-0 flex-1`}
                  />
                  <input
                    type="time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    className={`${field} min-w-0 flex-1`}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "Tomorrow, 6:00 am", time: "06:00" },
                    { label: "Tomorrow, 8:00 am", time: "08:00" },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setDate(tomorrow);
                        setTime(preset.time);
                      }}
                      className="well rounded-full px-3 py-1.5 text-xs text-plum"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted">
                {partnerName} won&apos;t see it before then.
                </p>
              </div>
            )}
          </>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          {!isPrivate && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit("draft")}
              className="rounded-full px-4 py-2.5 text-sm text-plum disabled:opacity-50"
            >
              Save draft
            </button>
          )}
          <button
            type="button"
            disabled={busy || !body.trim()}
            onClick={() => void submit("send")}
            className="chip-on rounded-full px-6 py-2.5 text-sm font-medium disabled:opacity-50"
          >
            {busy ? "Saving..." : sendLabel}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}