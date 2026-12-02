import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { noteDateKey } from "@/lib/notes";
import { dayName, questionCategoryLabel } from "@/lib/questions";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { QuestionPanel } from "@/components/questions/question-panel";

type Today = { q_day: string; q_id: number; q_body: string; q_category: string };

type Embedded = { body: string; category: string };

type PastRow = {
  id: string;
  user_id: string;
  day: string;
  body: string;
  daily_questions: Embedded | Embedded[] | null;
};

export default async function QuestionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const today = noteDateKey();

  const [{ data: todayRows }, { data: answers }, { data: profiles }, { data: past }, { data: count }] =
    await Promise.all([
      supabase.rpc("today_question"),
      supabase.from("question_answers").select("id, user_id, body").eq("day", today),
      supabase.from("profiles").select("id, display_name"),
      supabase
        .from("question_answers")
        .select("id, user_id, day, body, daily_questions(body, category)")
        .lt("day", today)
        .order("day", { ascending: false })
        .limit(120),
      supabase.rpc("answer_count", { p_day: today }),
    ]);

  const question = ((todayRows ?? []) as Today[])[0] ?? null;
  const partnerName =
    profiles?.find((p) => p.id !== user.id)?.display_name ?? "Your person";

  const mine = answers?.find((a) => a.user_id === user.id) ?? null;
  const theirs = answers?.find((a) => a.user_id !== user.id) ?? null;
  const partnerAnswered = Number(count ?? 0) - (mine ? 1 : 0) > 0;

  const days = new Map<
    string,
    { day: string; question: string; category: string | null; mine?: string; theirs?: string }
  >();

  for (const row of (past ?? []) as unknown as PastRow[]) {
    const q = Array.isArray(row.daily_questions)
      ? row.daily_questions[0]
      : row.daily_questions;
    const entry = days.get(row.day) ?? {
      day: row.day,
      question: q?.body ?? "A question",
      category: q?.category ?? null,
    };
    if (row.user_id === user.id) entry.mine = row.body;
    else entry.theirs = row.body;
    days.set(row.day, entry);
  }

  const history = [...days.values()];

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["question_answers"]} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            One a day
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Question of the day
          </h1>
        </header>

        <div className="mt-5">
          {question ? (
            <QuestionPanel
              day={today}
              questionId={question.q_id}
              text={question.q_body}
              category={questionCategoryLabel(question.q_category)}
              partnerName={partnerName}
              partnerAnswered={partnerAnswered}
              mine={mine ? { id: mine.id, body: mine.body } : null}
              theirs={theirs ? { body: theirs.body } : null}
            />
          ) : (
            <p className="text-center text-canvas/70">
              Today&apos;s question isn&apos;t available right now.
            </p>
          )}
        </div>

        {history.length > 0 && (
          <section className="mt-8">
            <div className="mb-4 flex items-center gap-3">
              <h2 className="font-display text-xl text-canvas">Earlier</h2>
              <span className="h-px flex-1 bg-canvas/20" />
            </div>

            <ul className="flex flex-col gap-4">
              {history.map((entry) => (
                <li key={entry.day} className="paper p-5">
                  <div className="flex items-center justify-between gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={12} />
                      {dayName(entry.day)}
                    </span>
                    {entry.category && (
                      <span>{questionCategoryLabel(entry.category)}</span>
                    )}
                  </div>

                  <p className="mt-2 font-display text-xl leading-snug text-plum">
                    {entry.question}
                  </p>

                  <div className="mt-3 flex flex-col gap-2.5">
                    <div className="well rounded-2xl p-3.5">
                      <p className="text-xs text-muted">You</p>
                      <p className="mt-0.5 whitespace-pre-wrap wrap-break-word font-hand text-xl leading-snug text-ink">
                        {entry.mine ?? "You didn't answer this one."}
                      </p>
                    </div>
                    <div className="well rounded-2xl p-3.5">
                      <p className="text-xs text-muted">{partnerName}</p>
                      <p className="mt-0.5 whitespace-pre-wrap wrap-break-word font-hand text-xl leading-snug text-ink">
                        {entry.mine
                          ? (entry.theirs ?? `${partnerName} didn't answer this one.`)
                          : "Hidden, because you didn't answer."}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}