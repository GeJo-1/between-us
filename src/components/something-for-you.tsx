"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mail, MailOpen, PenLine } from "lucide-react";
import { NOTE_MAX, NOTE_STARTERS } from "@/lib/notes";
import { markNoteRead, saveNote } from "@/app/note-actions";

type Note = { id: string; body: string; read: boolean };

type Props = {
  partnerName: string;
  theirs: Note | null;
  mine: Note | null;
};

const reveal = {
  initial: { opacity: 0, height: 0, rotateX: -35 },
  animate: { opacity: 1, height: "auto", rotateX: 0 },
  exit: { opacity: 0, height: 0, rotateX: -35 },
  transition: { type: "spring", stiffness: 260, damping: 28 },
} as const;

export function SomethingForYou({ partnerName, theirs, mine }: Props) {
  const [open, setOpen] = useState<"theirs" | "mine" | null>(null);
  const [seenId, setSeenId] = useState<string | null>(null);
  const [draft, setDraft] = useState(mine?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const unread = Boolean(theirs && !theirs.read && seenId !== theirs.id);

  function toggleTheirs() {
    if (!theirs) return;
    if (open === "theirs") {
      setOpen(null);
      return;
    }
    setOpen("theirs");
    if (!theirs.read && seenId !== theirs.id) {
      setSeenId(theirs.id);
      void markNoteRead(theirs.id);
    }
  }

  function toggleMine() {
    setError(null);
    if (open === "mine") {
      setOpen(null);
      return;
    }
    setDraft(mine?.body ?? "");
    setOpen("mine");
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await saveNote(draft);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setOpen(null);
    });
  }

  function addStarter(text: string) {
    setDraft((current) => (current.trim() ? current : text));
  }

  return (
    <section
      className="mx-auto -mt-2 mb-5 w-full max-w-md px-5"
      style={{ perspective: 800 }}
    >
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={toggleTheirs}
          disabled={!theirs}
          aria-expanded={open === "theirs"}
          className="relative flex items-center gap-2 rounded-full bg-canvas/10 py-2 pl-3.5 pr-4 text-sm text-canvas ring-1 ring-canvas/15 transition active:scale-95 disabled:opacity-60"
        >
          {open === "theirs" ? <MailOpen size={16} /> : <Mail size={16} />}
          {theirs ? `A note from ${partnerName}` : `No note from ${partnerName} yet`}
          {unread && (
            <motion.span
              aria-label="Unread"
              className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-rose ring-2 ring-canvas/20"
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={toggleMine}
          aria-expanded={open === "mine"}
          className="flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm text-canvas/80 ring-1 ring-canvas/15 transition active:scale-95"
        >
          <PenLine size={15} />
          {mine ? "Edit your note" : "Write yours"}
        </button>
      </div>

      <AnimatePresence initial={false} mode="wait">
        {open === "theirs" && theirs && (
          <motion.div
            key="theirs"
            {...reveal}
            style={{ transformOrigin: "top" }}
            className="overflow-hidden"
          >
            <div className="paper mt-3 p-5">
              <p className="text-xs text-muted">From {partnerName}</p>
              <div className="mt-2 max-h-52 overflow-y-auto pr-1">
                <p className="whitespace-pre-wrap wrap-break-word font-hand text-2xl leading-snug text-ink">
                  {theirs.body}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {open === "mine" && (
          <motion.div
            key="mine"
            {...reveal}
            style={{ transformOrigin: "top" }}
            className="overflow-hidden"
          >
            <div className="paper mt-3 p-5">
              <p className="text-xs text-muted">
                Your note for {partnerName}
                {mine?.read ? " (she has opened it)" : ""}
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {NOTE_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => addStarter(starter)}
                    className="well rounded-full px-3 py-1 text-xs text-plum"
                  >
                    {starter.trim()}
                  </button>
                ))}
              </div>

              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={NOTE_MAX}
                rows={5}
                placeholder="Something for her morning..."
                className="mt-3 w-full resize-none rounded-xl bg-transparent p-2 font-hand text-2xl leading-snug text-ink outline-none ring-1 ring-line focus:ring-rose"
              />

              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-muted">
                  {draft.length}/{NOTE_MAX}
                </span>
                <button
                  type="button"
                  onClick={save}
                  disabled={pending || !draft.trim()}
                  className="chip-on rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50"
                >
                  {pending ? "Saving..." : mine ? "Update note" : "Leave note"}
                </button>
              </div>

              {error && (
                <p role="alert" className="mt-2 text-sm text-rose">
                  {error}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}