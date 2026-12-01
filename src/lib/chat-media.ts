"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { newId } from "@/lib/uuid";

const BUCKET = "chat-media";
const urlCache = new Map<string, { url: string; expires: number }>();

function fresh(path: string | null) {
  if (!path) return null;
  const hit = urlCache.get(path);
  return hit && hit.expires > Date.now() ? hit.url : null;
}

export function useMediaUrl(path: string | null) {
  const [fetched, setFetched] = useState<{ path: string; url: string } | null>(
    null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!path || fresh(path)) return;
    let cancelled = false;

    createClient()
      .storage.from(BUCKET)
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) {
          setFailed(true);
          return;
        }
        urlCache.set(path, {
          url: data.signedUrl,
          expires: Date.now() + 50 * 60 * 1000,
        });
        setFetched({ path, url: data.signedUrl });
      });

    return () => {
      cancelled = true;
    };
  }, [path]);

  const url = fresh(path) ?? (fetched?.path === path ? fetched.url : null);
  return { url, failed: failed && !url };
}

export async function compressImage(file: File, maxSide = 1600) {
  if (!file.type.startsWith("image/")) {
    throw new Error("That file isn't a photo.");
  }

  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    if (!blob) throw new Error("no blob");

    return { blob, width, height };
  } catch {
    throw new Error("Couldn't read that photo. Try a different one.");
  }
}

export function pickRecorderMime() {
  const options = [
    "audio/webm;codecs=opus",
    "audio/mp4",
    "audio/webm",
    "audio/ogg;codecs=opus",
  ];
  return options.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function audioFormat(mime: string) {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base === "audio/mp4") return { ext: "m4a", type: "audio/mp4" };
  if (base === "audio/ogg") return { ext: "ogg", type: "audio/ogg" };
  return { ext: "webm", type: "audio/webm" };
}

export async function uploadMedia(
  blob: Blob,
  userId: string,
  ext: string,
  contentType: string
) {
  const supabase = createClient();

  const { data: spaceId, error: spaceError } =
    await supabase.rpc("chat_space_id");
  if (spaceError || !spaceId) {
    throw new Error("Couldn't reach the chat. Try again.");
  }

  const path = `${spaceId}/${userId}/${newId()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType, cacheControl: "31536000" });

  if (error) {
    throw new Error("Couldn't upload that. Check your connection and try again.");
  }

  return path;
}

export async function removeMedia(path: string) {
  await createClient().storage.from(BUCKET).remove([path]);
}