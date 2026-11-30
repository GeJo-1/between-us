"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { error: string };

export async function addReminder(input: {
  title: string;
  date: string;
  time: string;
  audience: "me" | "them" | "both";
}): Promise<Result> {
  const title = input.title.trim();
  if (!title) return { error: "Give the reminder a title." };
  if (title.length > 120) return { error: "Keep the title under 120 characters." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { error: "Pick a date." };
  }
  if (input.time && !/^\d{2}:\d{2}$/.test(input.time)) {
    return { error: "That time doesn't look right." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to sign in again." };

  const audience =
    input.audience === "me"
      ? "creator"
      : input.audience === "them"
        ? "partner"
        : "both";

  const { error } = await supabase.from("reminders").insert({
    created_by: user.id,
    title,
    due_date: input.date,
    due_time: input.time || null,
    audience,
  });

  if (error) return { error: "Couldn't save that. Try again in a moment." };

  revalidatePath("/");
  return { ok: true };
}

export async function setReminderDone(
  id: string,
  done: boolean
): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("reminders")
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq("id", id);

  if (error) return { error: "Couldn't update that. Try again." };

  revalidatePath("/");
  return { ok: true };
}

export async function deleteReminder(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("reminders").delete().eq("id", id);

  if (error) return { error: "Couldn't delete that. Try again." };

  revalidatePath("/");
  return { ok: true };
}