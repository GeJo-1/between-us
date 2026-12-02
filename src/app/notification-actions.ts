"use server";

import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";

type Result = { ok: true } | { error: string };

export async function sendTestNotification(): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to sign in again." };

  const { error } = await adminClient().from("notifications").insert({
    recipient_id: user.id,
    kind: "test",
    title: "Test notification",
    body: "If you can hear this, alerts are working.",
    url: "/notifications",
  });

  if (error) return { error: "Couldn't send the test." };
  return { ok: true };
}