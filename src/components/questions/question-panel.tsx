"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ANSWER_MAX } from "@/lib/questions";

type Props = {
  day: string;
  questionId: number;
  text: string;
  category: string | null;
  partnerName: string;
  partnerAnswered: boolean;
  mine: { id: string; body: string } | null;
  theirs: { body: string } | null;
};

function AnswerBox({ who, body }: { who: string; body: string }) {
  return (
    <div className="well rounded-2xl p-4">
      <p className="text-xs text-muted">{who}</p>
      <p className="mt-1 whitespace-pre-wrap wrap-break-word font-hand text-2xl leading-snug text-ink">
        {body}
      </p>
    </div>
  );
}

export function QuestionPanel({
  day,
  questionId,
  text,
  category,
  partnerName,
  partnerAnswered,
  mine,
  theirs,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(mine?.body ?? "");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const body = draft.trim();
    if (!body || busy) return;

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error: failed } = mine
      ? await supabase.from("question_answers").update({ body }).eq("id", mine.id)
      : await supabase
          .from("question_answers")
          .insert({ day, question_id: questionId, body });

    setBusy(false);

    if (failed) {
      setError("Couldn't save that. It may already be locked.");
      return;
    }

    setEditing(false);
    router.refresh();
  }

  return (
    <section className="paper p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted">
          <Sparkles size={13} />
          Today
        </span>
        {category && (
          <span className="well rounded-full px-2.5 py-0.5 text-[11px] text-plum">
            {category}
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-3xl leading-snug text-plum">{text}</p>

      {!mine || editing ? (
        <div className="mt-5">
          {partnerAnswered && !mine && (
            <p className="mb-2 text-sm text-plum">
              {partnerName} has already answered.
            </p>
          )}

          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={ANSWER_MAX}
            rows={5}
            placeholder="Your answer..."
            className="w-full resize-none rounded-xl bg-transparent p-3 font-hand text-2xl leading-snug text-ink outline-none ring-1 ring-line focus:ring-rose"
          />

          <p className="mt-2 text-xs text-muted">
            You&apos;ll see each other&apos;s answers once you&apos;ve both
            answered.
          </p>

          <div className="mt-3 flex items-center justify-end gap-2">
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraft(mine?.body ?? "");
                  setError(null);
                }}
                className="rounded-full px-4 py-2.5 text-sm text-muted"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => void save()}
              className="chip-on rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              {busy ? "Saving..." : mine ? "Save changes" : "Lock in my answer"}
            </button>
          </div>
        </div>
      ) : theirs ? (
        <div className="mt-5 flex flex-col gap-3">
          <AnswerBox who="You" body={mine.body} />
          <AnswerBox who={partnerName} body={theirs.body} />
          <p className="text-xs text-muted">Both answered, so these are locked.</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-3">
          <AnswerBox who="You" body={mine.body} />
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-plum">Waiting for {partnerName}...</p>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="well flex items-center gap-1.5 rounded-full px-4 py-2 text-sm text-plum"
            >
              <Pencil size={14} />
              Edit
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}
    </section>
  );
}