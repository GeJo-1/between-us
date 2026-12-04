import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMood } from "@/lib/moods";
import { nowIso, timeAgo, todayLabel } from "@/lib/time";
import { noteDateKey } from "@/lib/notes";
import { questionCategoryLabel } from "@/lib/questions";
import { AffectionCard } from "@/components/affection-card";
import { CheckInCard } from "@/components/check-in-card";
import { LiveRefresh } from "@/components/live-refresh";
import { NotificationBell } from "@/components/notification-bell";
import { GuideButton } from "@/components/guide-button";
import { PartnerHero } from "@/components/partner-hero";
import { QuestionCard } from "@/components/questions/question-card";
import { JarCard } from "@/components/jar/jar-card";
import { BucketCard } from "@/components/bucket/bucket-card";
import { LettersCard } from "@/components/letters/letters-card";
import { RemindersCard } from "@/components/reminders-card";
import { SomethingForYou } from "@/components/something-for-you";
import { StatusCard } from "@/components/status-card";

type TodayQuestion = { q_id: number; q_body: string; q_category: string };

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

  const [
    { count: unreadNotifications },
    { data: questionRows },
    { data: todayAnswers },
    { data: answerCount },
  ] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
    supabase.rpc("today_question"),
    supabase.from("question_answers").select("user_id").eq("day", today),
    supabase.rpc("answer_count", { p_day: today }),
  ]);

    const { count: jarCount } = await supabase
    .from("appreciation_notes")
    .select("id", { count: "exact", head: true });

  const { data: bucketRows } = await supabase
    .from("bucket_items")
    .select("status");
  const bucketTotal = bucketRows?.length ?? 0;
  const bucketDone = (bucketRows ?? []).filter((r) => r.status === "done").length;

    const { data: letterRows } = await supabase
    .from("letters")
    .select("author_id, unlock_at, opened_at");
  const nowMs = new Date(nowIso()).getTime();
  const lettersReady = (letterRows ?? []).filter(
    (l) =>
      l.author_id !== user.id &&
      !l.opened_at &&
      (!l.unlock_at || Date.parse(l.unlock_at) <= nowMs)
  ).length;

  const question = ((questionRows ?? []) as TodayQuestion[])[0] ?? null;
  const answeredByMe = (todayAnswers ?? []).some((a) => a.user_id === user.id);
  const answeredByThem = (todayAnswers ?? []).some((a) => a.user_id !== user.id);
  const partnerAnswered =
    Number(answerCount ?? 0) - (answeredByMe ? 1 : 0) > 0;
  const questionState = !answeredByMe
    ? "open"
    : answeredByThem
      ? "revealed"
      : "waiting";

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
      <GuideButton />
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
        {question && (
          <QuestionCard
            text={question.q_body}
            category={questionCategoryLabel(question.q_category)}
            state={questionState}
            partnerAnswered={partnerAnswered}
            partnerName={partnerName}
          />
        )}

        <JarCard count={jarCount ?? 0} />

        <BucketCard done={bucketDone} total={bucketTotal} />

        <LettersCard ready={lettersReady} />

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