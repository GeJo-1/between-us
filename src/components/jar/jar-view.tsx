"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { JAR_BODY_MAX, slipColor } from "@/lib/jar";
import { JarGraphic } from "@/components/jar/jar-graphic";

export type JarNote = {
  id: string;
  body: string;
  color: number;
  audience: "partner" | "both";
  mine: boolean;
  when: string;
};

type Filter = "all" | "for-me" | "from-me";

function Slip({ note, big = false }: { note: JarNote; big?: boolean }) {
  return (
    <div
      className="rounded-2xl p-4 text-[#33302a] shadow-md"
      style={{
        backgroundColor: slipColor(note.color),
        boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08), 0 8px 14px -8px rgba(0,0,0,0.35)",
      }}
    >
      <p
        className={`whitespace-pre-wrap wrap-break-word font-hand leading-snug ${
          big ? "text-3xl" : "text-2xl"
        }`}
      >
        {note.body}
      </p>
    </div>
  );
}

export function JarView({
  partnerName,
  notes,
}: {
  partnerName: string;
  notes: JarNote[];
}) {
  const router = useRouter();
  const lastId = useRef<string | null>(null);

  const [drawn, setDrawn] = useState<JarNote | null>(null);
  const [emptyDraw, setEmptyDraw] = useState(false);
  const [draft, setDraft] = useState("");
  const [audience, setAudience] = useState<"partner" | "both">("partner");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pool = notes.filter((n) => !n.mine);
  const filtered = notes.filter((n) =>
    filter === "all" ? true : filter === "for-me" ? !n.mine : n.mine
  );

  function draw() {
    setError(null);
    if (pool.length === 0) {
      setDrawn(null);
      setEmptyDraw(true);
      return;
    }
    setEmptyDraw(false);

    const options = pool.length > 1 ? pool.filter((n) => n.id !== lastId.current) : pool;
    const pick = options[Math.floor(Math.random() * options.length)];
    lastId.current = pick.id;
    setDrawn(pick);
  }

  async function drop() {
    const body = draft.trim();
    if (!body || busy) return;

    setBusy(true);
    setError(null);

    const { error: failed } = await createClient()
      .from("appreciation_notes")
      .insert({ body, audience });

    setBusy(false);

    if (failed) {
      setError("Couldn't drop that in. Try again in a moment.");
      return;
    }

    setDraft("");
    router.refresh();
  }

  async function remove(id: string) {
    setError(null);
    setConfirmId(null);

    const { error: failed } = await createClient()
      .from("appreciation_notes")
      .delete()
      .eq("id", id);

    if (failed) {
      setError("Couldn't delete that. Try again.");
      return;
    }

    if (drawn?.id === id) setDrawn(null);
    router.refresh();
  }

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  return (
    <div className="mt-5 flex flex-col gap-5">
      <section className="paper p-5 text-center">
        <JarGraphic colors={notes.map((n) => n.color)} />

        <p className="mt-2 font-display text-2xl text-plum">
          {notes.length === 0
            ? "The jar is empty"
            : `${notes.length} ${notes.length === 1 ? "slip" : "slips"} in the jar`}
        </p>

        <button
          type="button"
          onClick={draw}
          className="chip-on mx-auto mt-4 flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition active:scale-95"
        >
          <Sparkles size={16} />
          Draw a slip
        </button>

        <AnimatePresence mode="wait">
          {drawn && (
            <motion.div
              key={drawn.id}
              initial={{ opacity: 0, y: 28, rotate: -5, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="mt-5 text-left"
            >
              <Slip note={drawn} big />
              <p className="mt-2 text-center text-xs text-muted">
                From {partnerName} · {drawn.when}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {emptyDraw && (
          <p className="mt-4 text-sm text-muted">
            Nothing from {partnerName} in the jar yet.
          </p>
        )}
      </section>

      <section className="paper p-5">
        <h2 className="font-display text-xl text-plum">Drop one in</h2>
        <p className="mt-1 text-sm text-muted">
          Something you appreciate. Small is fine.
        </p>

        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={JAR_BODY_MAX}
          rows={3}
          placeholder="Something I appreciate..."
          className="mt-3 w-full resize-none rounded-xl bg-transparent p-3 font-hand text-2xl leading-snug text-ink outline-none ring-1 ring-line focus:ring-rose"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(
            [
              ["partner", `For ${partnerName}`],
              ["both", "About us both"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAudience(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs ${
                audience === key ? "chip-on font-medium" : "well text-plum"
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted">
            {draft.length}/{JAR_BODY_MAX}
          </span>
        </div>

        <button
          type="button"
          disabled={busy || !draft.trim()}
          onClick={() => void drop()}
          className="chip-on mt-4 w-full rounded-full px-5 py-3 text-sm font-medium disabled:opacity-50"
        >
          {busy ? "Dropping..." : "Drop it in the jar"}
        </button>

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>

      {notes.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="font-display text-xl text-canvas">In the jar</h2>
            <span className="h-px flex-1 bg-canvas/20" />
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setFilter("all")} className={chip(filter === "all")}>
              All
            </button>
            <button type="button" onClick={() => setFilter("for-me")} className={chip(filter === "for-me")}>
              For you
            </button>
            <button type="button" onClick={() => setFilter("from-me")} className={chip(filter === "from-me")}>
              From you
            </button>
          </div>

          <ul className="mt-4 flex flex-col gap-3">
            {filtered.length === 0 && (
              <li className="text-sm text-canvas/70">Nothing here yet.</li>
            )}

            {filtered.map((note) => (
              <li key={note.id}>
                <Slip note={note} />
                <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-xs text-canvas/70">
                  <span>
                    {note.mine ? "You" : partnerName}
                    {note.audience === "both" ? " · About us both" : ""} · {note.when}
                  </span>

                  {note.mine &&
                    (confirmId === note.id ? (
                      <span className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-canvas/70"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(note.id)}
                          className="font-medium text-canvas"
                        >
                          Delete
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label="Delete this slip"
                        onClick={() => setConfirmId(note.id)}
                        className="p-1 text-canvas/70 active:scale-90"
                      >
                        <Trash2 size={14} />
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}