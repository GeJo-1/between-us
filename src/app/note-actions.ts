"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { NOTE_MAX } from "@/lib/notes";

type Result = { ok: true } | { error: string };

export async function saveNote(raw: string): Promise<Result> {
  const body = raw.trim();
  if (!body) return { error: "Write something first." };
  if (body.length > NOTE_MAX) {
    return { error: `Keep it under ${NOTE_MAX} characters.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to sign in again." };

  const { error } = await supabase.from("morning_notes").upsert(
    {
      sender_id: user.id,
      body,
      read_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "sender_id,note_date" }
  );

  if (error) return { error: "Couldn't save that. Try again in a moment." };

  revalidatePath("/");
  return { ok: true };
}

export async function markNoteRead(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("mark_note_read", { note_id: id });
  revalidatePath("/");
}