"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { newId } from "@/lib/uuid";

const BUCKET = "shared-files";
const urlCache = new Map<string, { url: string; expires: number }>();

function fresh(path: string | null) {
  if (!path) return null;
  const hit = urlCache.get(path);
  return hit && hit.expires > Date.now() ? hit.url : null;
}

export function useSavedUrl(path: string | null) {
  const [fetched, setFetched] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (!path || fresh(path)) return;
    let cancelled = false;

    createClient()
      .storage.from(BUCKET)
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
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

  return fresh(path) ?? (fetched?.path === path ? fetched.url : null);
}

export async function uploadSaved(
  blob: Blob,
  userId: string,
  ext: string,
  contentType: string
) {
  const supabase = createClient();

  const { data: spaceId, error: spaceError } = await supabase.rpc("chat_space_id");
  if (spaceError || !spaceId) {
    throw new Error("Couldn't reach your space. Try again.");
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

export async function removeSaved(path: string) {
  await createClient().storage.from(BUCKET).remove([path]);
}

export async function downloadSaved(path: string, name: string) {
  const { data, error } = await createClient()
    .storage.from(BUCKET)
    .createSignedUrl(path, 120, { download: name });

  if (error || !data) throw new Error("Couldn't prepare that download.");
  window.location.href = data.signedUrl;
}