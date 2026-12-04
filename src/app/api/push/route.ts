import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { adminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type NotificationRecord = {
  id: string;
  recipient_id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string;
};

function inQuietHours(now: string, start: string, end: string) {
  if (start === end) return false;
  if (start < end) return now >= start && now < end;
  return now >= start || now < end;
}

export async function POST(request: Request) {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-push-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    return NextResponse.json({ error: "push not configured" }, { status: 500 });
  }

  let body: { type?: string; record?: NotificationRecord };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const record = body.record;
  if (body.type !== "INSERT" || !record?.recipient_id) {
    return NextResponse.json({ skipped: true });
  }

  const admin = adminClient();

  const { data: prefs } = await admin
    .from("notification_prefs")
    .select("quiet_enabled, quiet_start, quiet_end")
    .eq("user_id", record.recipient_id)
    .maybeSingle();

  if (prefs?.quiet_enabled) {
    // Accra is UTC+0 all year, so the clock in UTC is the local clock.
    const now = new Date().toISOString().slice(11, 16);
    const start = String(prefs.quiet_start).slice(0, 5);
    const end = String(prefs.quiet_end).slice(0, 5);
    if (inQuietHours(now, start, end)) {
      return NextResponse.json({ skipped: "quiet hours" });
    }
  }

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh_key, auth_key")
    .eq("user_id", record.recipient_id);

  if (!subs || subs.length === 0) {
    return NextResponse.json({ skipped: "no devices" });
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

    const { count: unread } = await admin
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", record.recipient_id)
    .is("read_at", null);

  const message = JSON.stringify({
    id: record.id,
    kind: record.kind,
    title: record.title,
    body: record.body,
    url: record.url,
    badge: unread ?? 1,
  });

  let sent = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh_key, auth: sub.auth_key },
          },
          message,
          { urgency: "high", TTL: 60 * 60 * 24 }
        );
        sent += 1;
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        } else {
          console.error("Push failed:", code);
        }
      }
    })
  );

  return NextResponse.json({ sent });
}