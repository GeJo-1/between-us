"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { DURATIONS, STATUSES, type DurationKey } from "@/lib/statuses";
import { untilLabel } from "@/lib/time";
import { StatusIcon } from "@/components/status-icon";
import { clearStatus, setStatus } from "@/app/actions";

type Current = {
  status: string;
  note: string | null;
  expiresAt: string;
} | null;

export function StatusCard({ current }: { current: Current }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatusKey] = useState<string | null>(current?.status ?? null);
  const [expiresAt, setExpiresAt] = useState<string | null>(
    current?.expiresAt ?? null
  );
  const [duration, setDuration] = useState<DurationKey>("3h");
  const [note, setNote] = useState(current?.note ?? "");
  const [error, setError] = useState<string | null>(null);

  function save(nextStatus: string, nextDuration: DurationKey, nextNote: string) {
    setError(null);
    startTransition(async () => {
      const result = await setStatus(nextStatus, nextDuration, nextNote);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setStatusKey(nextStatus);
      setExpiresAt(result.expiresAt);
    });
  }

  function clear() {
    setError(null);
    startTransition(async () => {
      const result = await clearStatus();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setStatusKey(null);
      setExpiresAt(null);
      setNote("");
    });
  }

  return (
    <section className="paper p-5">
      <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted">
        {status && (
          <span
            aria-hidden="true"
            className="h-2 w-2 animate-pulse rounded-full bg-rose"
          />
        )}
        {status ? "Live" : "Status"}
      </p>
      <h2 className="font-display text-2xl text-plum">Where are you at?</h2>
      <p className="mt-1 text-sm text-muted">One tap. It clears itself.</p>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {STATUSES.map((item, index) => {
          const selected = status === item.key;
          const isLonelyLast =
            STATUSES.length % 2 === 1 && index === STATUSES.length - 1;
          return (
            <button
              key={item.key}
              type="button"
              disabled={pending}
              onClick={() => save(item.key, duration, note)}
              data-selected={selected}
              style={{ "--tone": item.tone } as React.CSSProperties}
              className={`status-tile flex items-center gap-2.5 py-3 pl-4 pr-3 text-left text-sm text-ink disabled:opacity-60 ${
                isLonelyLast ? "col-span-2" : ""
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-plum"
                style={{ backgroundColor: `${item.tone}66` }}
              >
                <StatusIcon status={item.key} size={18} />
              </span>
              {item.label}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}

      <AnimatePresence initial={false}>
        {status && expiresAt && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-5 flex flex-col gap-4 border-t border-line px-1 pb-2 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-plum">Set until {untilLabel(expiresAt)}</p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={clear}
                  className="flex items-center gap-1 text-sm text-rose disabled:opacity-60"
                >
                  <X size={15} />
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((item) => (
                  <motion.button
                    key={item.key}
                    type="button"
                    disabled={pending}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => {
                      setDuration(item.key);
                      save(status, item.key, note);
                    }}
                    className={`rounded-full px-4 py-2 text-sm transition-colors disabled:opacity-60 ${
                      duration === item.key ? "chip-on" : "well text-muted"
                    }`}
                  >
                    {item.label}
                  </motion.button>
                ))}
              </div>

              <div className="flex items-end gap-2">
                <label className="flex flex-1 flex-col gap-1.5 text-sm text-muted">
                  A short note (optional)
                  <input
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={140}
                    placeholder="Back around 7"
                    className="well rounded-2xl px-4 py-3 text-base text-ink outline-none transition focus:ring-2 focus:ring-rose/40"
                  />
                </label>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => save(status, duration, note)}
                  className="key-plum px-5 py-3 text-sm font-medium disabled:opacity-60"
                >
                  Save
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}