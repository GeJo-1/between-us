"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { STATIONERY } from "@/lib/our-notes";
import {
  LETTER_BODY_MAX,
  LETTER_STARTERS,
  LETTER_TITLE_MAX,
} from "@/lib/letters";

type Initial = {
  id: string;
  title: string;
  body: string;
  stationery: string;
  unlockAt: string | null;
  sealed: boolean;
};

type Props = {
  partnerName: string;
  today: string;
  tomorrow: string;
  initial?: Initial;
};

const field =
  "w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

export function LetterEditor({ partnerName, today, tomorrow, initial }: Props) {
  const router = useRouter();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [stationery, setStationery] = useState(initial?.stationery ?? "cream");
  const [mode, setMode] = useState<"anytime" | "date">(
    initial?.unlockAt ? "date" : "anytime"
  );
  const [date, setDate] = useState(initial?.unlockAt?.slice(0, 10) ?? tomorrow);
  const [time, setTime] = useState(initial?.unlockAt?.slice(11, 16) ?? "08:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(seal: boolean) {
    if (busy) return;

    const name = title.trim();
    const text = body.trim();
    if (!name) {
      setError("Give the letter a title.");
      return;
    }
    if (!text) {
      setError("Write the letter first.");
      return;
    }

    let unlockAt: string | null = null;
    if (mode === "date") {
      const ms = Date.parse(`${date}T${time}:00Z`);
      if (!date || !time || Number.isNaN(ms) || ms <= Date.now() + 60_000) {
        setError("Pick a time in the future.");
        return;
      }
      unlockAt = new Date(ms).toISOString();
    }

    setBusy(true);
    setError(null);

    const supabase = createClient();

    try {
      if (initial) {
        const changes: Record<string, unknown> = {
          title: name,
          stationery,
          unlock_at: unlockAt,
        };
        if (!initial.sealed && seal) changes.sealed_at = new Date().toISOString();

        const { error: failed } = await supabase
          .from("letters")
          .update(changes)
          .eq("id", initial.id);
        if (failed) throw new Error("Couldn't save that. It may already be opened.");

        const { error: contentFailed } = await supabase
          .from("letter_contents")
          .upsert({ letter_id: initial.id, body: text }, { onConflict: "letter_id" });
        if (contentFailed) throw new Error("Couldn't save the letter. Try again.");

        router.push(
          initial.sealed || seal ? `/letters/${initial.id}` : "/letters?tab=drafts"
        );
        router.refresh();
        return;
      }

      const { data: created, error: failed } = await supabase
        .from("letters")
        .insert({
          title: name,
          stationery,
          unlock_at: unlockAt,
          sealed_at: seal ? new Date().toISOString() : null,
        })
        .select("id")
        .single();

      if (failed || !created) throw new Error("Couldn't save that. Try again in a moment.");

      const { error: contentFailed } = await supabase
        .from("letter_contents")
        .insert({ letter_id: created.id, body: text });

      if (contentFailed) {
        await supabase.from("letters").delete().eq("id", created.id);
        throw new Error("Couldn't save the letter. Try again.");
      }

      router.push(seal ? "/letters?tab=sent" : "/letters?tab=drafts");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-40 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href={initial?.sealed ? `/letters/${initial.id}` : "/letters"}
        className="inline-flex items-center gap-1.5 text-sm text-canvas/75"
      >
        <ArrowLeft size={16} />
        Letters
      </Link>

      <h1 className="mt-3 font-display text-3xl leading-tight text-canvas">
        {initial ? "Edit letter" : `A letter for ${partnerName}`}
      </h1>

      <section className="paper mt-5 p-5">
        <p className="text-xs text-muted">When should they open it?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LETTER_STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => setTitle(starter)}
              className={`rounded-full px-3 py-1.5 text-xs ${
                title === starter ? "chip-on font-medium" : "well text-plum"
              }`}
            >
              {starter.replace("Open ", "")}
            </button>
          ))}
        </div>

        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={LETTER_TITLE_MAX}
          placeholder="Open when..."
          className={`${field} mt-3`}
        />
      </section>

      <div className="stationery mt-4 p-5" data-stationery={stationery}>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={LETTER_BODY_MAX}
          rows={12}
          placeholder="Write it the way you'd say it..."
          className="s-lines w-full resize-none bg-transparent font-hand text-2xl leading-8 outline-none placeholder:opacity-45"
        />
        <p className="mt-2 text-xs opacity-60">
          {body.length}/{LETTER_BODY_MAX}
        </p>
      </div>

      <section className="paper mt-4 p-5">
        <p className="text-xs text-muted">Stationery</p>
        <div className="mt-2 flex gap-2.5">
          {STATIONERY.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-label={s.label}
              aria-pressed={stationery === s.key}
              onClick={() => setStationery(s.key)}
              className="flex flex-col items-center gap-1.5 text-[11px] text-muted"
            >
              <span
                className={`stationery s-mini block h-12 w-10 rounded-lg ${
                  stationery === s.key
                    ? "ring-2 ring-rose ring-offset-2 ring-offset-transparent"
                    : ""
                }`}
                data-stationery={s.key}
              />
              {s.label}
            </button>
          ))}
        </div>

        <p className="mt-5 text-xs text-muted">Available</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              ["anytime", "Right away"],
              ["date", "On a date"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`rounded-full px-4 py-2 text-sm ${
                mode === key ? "chip-on font-medium" : "well text-plum"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "date" && (
          <div className="mt-3">
            <div className="flex gap-2">
              <input
                type="date"
                value={date}
                min={today}
                onChange={(event) => setDate(event.target.value)}
                className={`${field} min-w-0 flex-1`}
              />
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className={`${field} min-w-0 flex-1`}
              />
            </div>
            <p className="mt-2 text-xs text-muted">
              {partnerName} can&apos;t open it before then.
            </p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          {!initial?.sealed && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit(false)}
              className="rounded-full px-4 py-2.5 text-sm text-plum disabled:opacity-50"
            >
              Save draft
            </button>
          )}
          <button
            type="button"
            disabled={busy || !title.trim() || !body.trim()}
            onClick={() => void submit(initial?.sealed ? false : true)}
            className="chip-on rounded-full px-6 py-2.5 text-sm font-medium disabled:opacity-50"
          >
            {busy ? "Saving..." : initial?.sealed ? "Save changes" : "Seal & send"}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}