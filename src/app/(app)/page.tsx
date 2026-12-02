import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMood } from "@/lib/moods";
import { nowIso, timeAgo, todayLabel } from "@/lib/time";
import { noteDateKey } from "@/lib/notes";
import { AffectionCard } from "@/components/affection-card";
import { CheckInCard } from "@/components/check-in-card";
import { LiveRefresh } from "@/components/live-refresh";
import { NotificationBell } from "@/components/notification-bell";
import { PartnerHero } from "@/components/partner-hero";
import { RemindersCard } from "@/components/reminders-card";
import { SomethingForYou } from "@/components/something-for-you";
import { StatusCard } from "@/components/status-card";

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");

  const partner = profiles?.find((p) => p.id !== user.id);

  const { data: theirs } = partner
    ? await supabase
        .from("check_ins")
        .select("mood, created_at")
        .eq("user_id", partner.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const { data: statuses } = await supabase
    .from("current_statuses")
    .select("user_id, status, note, expires_at")
    .gt("expires_at", nowIso());

  const today = noteDateKey();

  const { data: notes } = await supabase
    .from("morning_notes")
    .select("id, sender_id, body, read_at")
    .eq("note_date", today);

  const { data: reminders } = await supabase
    .from("reminders")
    .select("id, created_by, title, due_date, due_time, audience")
    .is("done_at", null)
    .order("due_date", { ascending: true })
    .order("due_time", { ascending: true, nullsFirst: false });

  const { count: unreadNotifications } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  const theirNote = notes?.find((n) => n.sender_id !== user.id);
  const myNote = notes?.find((n) => n.sender_id === user.id);

  const myStatus = statuses?.find((s) => s.user_id === user.id);
  const theirMood = theirs ? getMood(theirs.mood) : null;
  const partnerName = partner?.display_name ?? "Your person";

  const reminderItems = (reminders ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    date: r.due_date,
    time: r.due_time,
    audience: r.audience as "creator" | "partner" | "both",
    mine: r.created_by === user.id,
  }));

  return (
    <div className="relative mx-auto w-full max-w-md md:pt-6">
      <LiveRefresh />
      <NotificationBell unread={unreadNotifications ?? 0} />

      <PartnerHero
        date={todayLabel()}
        partnerName={partnerName}
        mood={theirs?.mood ?? null}
        moodLabel={theirMood?.label ?? null}
        moodAgo={theirs ? timeAgo(theirs.created_at) : null}
      />

      <SomethingForYou
        partnerName={partnerName}
        theirs={
          theirNote
            ? {
                id: theirNote.id,
                body: theirNote.body,
                read: Boolean(theirNote.read_at),
              }
            : null
        }
        mine={
          myNote
            ? {
                id: myNote.id,
                body: myNote.body,
                read: Boolean(myNote.read_at),
              }
            : null
        }
      />

      <main className="flex flex-col gap-5 px-5 pb-32">
        <CheckInCard partnerName={partnerName} />

        <AffectionCard partnerName={partnerName} />

        <StatusCard
          current={
            myStatus
              ? {
                  status: myStatus.status,
                  note: myStatus.note,
                  expiresAt: myStatus.expires_at,
                }
              : null
          }
        />

        <RemindersCard
          partnerName={partnerName}
          today={today}
          items={reminderItems}
        />
      </main>
    </div>
  );
}