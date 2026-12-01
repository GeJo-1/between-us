"use server";

import { createClient } from "@/lib/supabase/server";
import { STATUSES } from "@/lib/statuses";

export async function sendStatus(
  status: string,
  note: string
): Promise<{ ok: true } | { error: string }> {
  if (!STATUSES.some((item) => item.key === status)) {
    return { error: "That isn't one of the options." };
  }

  const cleanNote = note.trim().slice(0, 140);
  const supabase = await createClient();

  const { error } = await supabase.from("current_statuses").upsert(
    {
      status,
      note: cleanNote || null,
      expires_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { error: "Couldn't send that. Try again in a moment." };
  }

  return { ok: true };
}