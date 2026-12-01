"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage, removeMedia, uploadMedia } from "@/lib/chat-media";
import { dominantColor } from "@/lib/album-color";
import { newId } from "@/lib/uuid";
import {
  ALBUM_CATEGORIES,
  CAPTION_MAX,
  LOCATION_MAX,
  MAX_PHOTOS,
} from "@/lib/album";

type Picked = { id: string; file: File; url: string };

const field =
  "w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

export function NewPost() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const [picked, setPicked] = useState<Picked[]>([]);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((f) =>
      f.type.startsWith("image/")
    );
    event.target.value = "";
    if (files.length === 0) return;

    setError(null);
    setPicked((current) => {
      const room = MAX_PHOTOS - current.length;
      const added = files.slice(0, room).map((file) => {
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        return { id: newId(), file, url };
      });
      return [...current, ...added];
    });
  }

  function removePicked(id: string) {
    setPicked((current) => current.filter((p) => p.id !== id));
  }

  async function submit() {
    if (picked.length === 0 || busy) return;

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const uploadedPaths: string[] = [];

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      const rows: {
        path: string;
        thumb_path: string;
        width: number;
        height: number;
      }[] = [];

      let tint: string | null = null;

      for (let i = 0; i < picked.length; i++) {
        setProgress(`Uploading ${i + 1} of ${picked.length}...`);
        const full = await compressImage(picked[i].file);
        const thumb = await compressImage(picked[i].file, 480);
        if (i === 0) tint = await dominantColor(thumb.blob);

        const path = await uploadMedia(full.blob, user.id, "jpg", "image/jpeg");
        uploadedPaths.push(path);
        const thumbPath = await uploadMedia(
          thumb.blob,
          user.id,
          "jpg",
          "image/jpeg"
        );
        uploadedPaths.push(thumbPath);

        rows.push({
          path,
          thumb_path: thumbPath,
          width: full.width,
          height: full.height,
        });
      }

      setProgress("Saving...");

      const { data: created, error: postError } = await supabase
        .from("album_posts")
        .insert({
          caption: caption.trim() || null,
          category,
          location: location.trim() || null,
          tint,
        })
        .select("id")
        .single();

      if (postError || !created) {
        throw new Error("Couldn't save the post. Try again in a moment.");
      }

      const { error: mediaError } = await supabase.from("album_media").insert(
        rows.map((row, position) => ({
          post_id: created.id,
          ...row,
          position,
        }))
      );

      if (mediaError) {
        await supabase.from("album_posts").delete().eq("id", created.id);
        throw new Error("Couldn't save the photos. Try again in a moment.");
      }

      router.push(`/album/${created.id}`);
      router.refresh();
    } catch (caught) {
      await Promise.all(uploadedPaths.map((path) => removeMedia(path)));
      setError(
        caught instanceof Error ? caught.message : "Something went wrong."
      );
      setBusy(false);
      setProgress("");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 pb-32 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href="/album"
        className="inline-flex items-center gap-1.5 text-sm text-canvas/70"
      >
        <ArrowLeft size={16} />
        Album
      </Link>

      <h1 className="mt-3 font-display text-3xl leading-tight text-canvas">
        Add to the album
      </h1>

      <section className="paper mt-5 p-5">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={onPick}
        />

        <div className="grid grid-cols-3 gap-2">
          {picked.map((p) => (
            <div
              key={p.id}
              className="relative aspect-square overflow-hidden rounded-xl bg-black/10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                disabled={busy}
                onClick={() => removePicked(p.id)}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white disabled:opacity-50"
              >
                <X size={14} />
              </button>
            </div>
          ))}

          {picked.length < MAX_PHOTOS && (
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="well flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-xs text-plum transition active:scale-95 disabled:opacity-50"
            >
              <ImagePlus size={22} />
              {picked.length === 0 ? "Add photos" : "Add more"}
            </button>
          )}
        </div>

        <p className="mt-2 text-xs text-muted">Up to {MAX_PHOTOS} photos.</p>

        <textarea
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          maxLength={CAPTION_MAX}
          rows={3}
          placeholder="Write something about it (optional)"
          className={`${field} mt-4 resize-none`}
        />

        <div className="mt-4 flex flex-wrap gap-1.5">
          {ALBUM_CATEGORIES.map((c) => (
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
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          maxLength={LOCATION_MAX}
          placeholder="Where was this? (optional)"
          className={`${field} mt-4`}
        />

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs text-muted">{progress}</span>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy || picked.length === 0}
            className="chip-on rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
          >
            {busy ? "Posting..." : "Post"}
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