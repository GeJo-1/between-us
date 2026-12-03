"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Lock, Mail, Pencil, PenLine, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  id: string;
  mine: boolean;
  title: string;
  stationery: string;
  body: string | null;
  status: string;
  canOpen: boolean;
  lockedText: string | null;
  opened: boolean;
  canEdit: boolean;
  authorName: string;
};

export function LetterView({
  id,
  mine,
  title,
  stationery,
  body,
  status,
  canOpen,
  lockedText,
  opened,
  canEdit,
  authorName,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    if (busy) return;
    setBusy(true);
    setError(null);

    const { error: failed } = await createClient().rpc("open_letter", { p_id: id });

    if (failed) {
      setBusy(false);
      setError("Couldn't open it. Try again.");
      return;
    }

    router.refresh();
  }

  async function remove() {
    setError(null);
    const { error: failed } = await createClient()
      .from("letters")
      .delete()
      .eq("id", id);

    if (failed) {
      setConfirming(false);
      setError("Couldn't delete that. Try again.");
      return;
    }

    router.push("/letters");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-40 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href="/letters"
        className="inline-flex items-center gap-1.5 text-sm text-canvas/75"
      >
        <ArrowLeft size={16} />
        Letters
      </Link>

      {body !== null ? (
        <motion.article
          key="letter"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 22 }}
          className="stationery mt-4 p-6"
          data-stationery={stationery}
        >
          <p className="text-xs opacity-70">
            {mine ? "Your letter" : `From ${authorName}`}
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight">{title}</h1>
          <p className="s-lines mt-4 whitespace-pre-wrap wrap-break-word font-hand text-2xl leading-8">
            {body}
          </p>
          <p className="mt-5 text-xs opacity-65">{status}</p>
        </motion.article>
      ) : (
        <div
          className="stationery mt-4 flex flex-col items-center p-8 text-center"
          data-stationery={stationery}
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-black/10">
            {canOpen ? <Mail size={36} /> : <Lock size={32} />}
          </span>
          <p className="mt-5 text-xs opacity-70">From {authorName}</p>
          <h1 className="mt-2 font-display text-3xl leading-tight">{title}</h1>

          {canOpen ? (
            <>
              <p className="mt-3 text-sm opacity-70">
                Open it whenever it feels like the right moment.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void open()}
                className="chip-on mt-6 rounded-full px-8 py-3 text-sm font-medium disabled:opacity-60"
              >
                {busy ? "Opening..." : "Open it"}
              </button>
            </>
          ) : (
            <p className="mt-3 text-sm opacity-70">
              {lockedText ?? "This one isn't ready yet."}
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!mine && opened && (
          <Link
            href="/letters/new"
            className="chip-on flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium"
          >
            <PenLine size={15} />
            Write one back
          </Link>
        )}

        {canEdit && (
          <Link
            href={`/letters/new?edit=${id}`}
            className="flex items-center gap-1.5 rounded-full bg-canvas/10 px-4 py-2.5 text-sm text-canvas ring-1 ring-canvas/20"
          >
            <Pencil size={14} />
            Edit
          </Link>
        )}

        {mine &&
          (confirming ? (
            <span className="flex items-center gap-2 text-sm text-canvas">
              Delete this letter?
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-full px-3 py-1.5 text-canvas/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void remove()}
                className="chip-on rounded-full px-3 py-1.5 font-medium"
              >
                Delete
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1.5 px-2 py-2 text-sm text-canvas/70"
            >
              <Trash2 size={14} />
              Delete
            </button>
          ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}
    </div>
  );
}