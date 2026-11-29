"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MOODS } from "@/lib/moods";
import { AFFECTIONS } from "@/lib/affection";
import { DURATIONS, STATUSES, expiryFor } from "@/lib/statuses";

export async function sendCheckIn(
  mood: string
): Promise<{ id: string } | { error: string }> {
  if (!MOODS.some((item) => item.key === mood)) {
    return { error: "That mood isn't one of the options." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("check_ins")
    .insert({ mood })
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Couldn't send that. Try again in a moment." };
  }

  revalidatePath("/");
  return { id: data.id };
}

export async function addCheckInDetails(
  id: string,
  energy: number | null,
  note: string
): Promise<{ ok: true } | { error: string }> {
  if (
    energy !== null &&
    (!Number.isInteger(energy) || energy < 1 || energy > 5)
  ) {
    return { error: "Energy has to be between 1 and 5." };
  }

  const cleanNote = note.trim().slice(0, 500);
  const supabase = await createClient();

  const { error } = await supabase
    .from("check_ins")
    .update({ energy, note: cleanNote || null })
    .eq("id", id);

  if (error) {
    return { error: "Couldn't save that. Try again in a moment." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function setStatus(
  status: string,
  duration: string,
  note: string
): Promise<{ expiresAt: string } | { error: string }> {
  if (!STATUSES.some((item) => item.key === status)) {
    return { error: "That isn't one of the options." };
  }

  const choice = DURATIONS.find((item) => item.key === duration);
  if (!choice) {
    return { error: "That isn't a valid length of time." };
  }

  const expiresAt = expiryFor(choice.key).toISOString();
  const cleanNote = note.trim().slice(0, 140);
  const supabase = await createClient();

  const { error } = await supabase.from("current_statuses").upsert(
    {
      status,
      note: cleanNote || null,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { error: "Couldn't update that. Try again in a moment." };
  }

  revalidatePath("/");
  return { expiresAt };
}

export async function clearStatus(): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You've been signed out. Please sign in again." };
  }

  const { error } = await supabase
    .from("current_statuses")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    return { error: "Couldn't clear that. Try again in a moment." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function sendAffection(
  kind: string
): Promise<{ id: string } | { error: string }> {
  if (!AFFECTIONS.some((item) => item.key === kind)) {
    return { error: "That isn't one of the options." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("affection_events")
    .insert({ kind })
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Couldn't send that. Try again in a moment." };
  }

  revalidatePath("/");
  return { id: data.id };
}