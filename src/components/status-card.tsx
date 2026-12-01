"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { STATUSES, getStatus } from "@/lib/statuses";
import { StatusIcon } from "@/components/status-icon";
import { sendStatus } from "@/app/status-actions";

export function StatusCard({ partnerName }: { partnerName: string }) {
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sentKey, setSentKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const chosen = selected ? getStatus(selected) : null;
  const sent = sentKey ? getStatus(sentKey) : null;

  function pick(key: string) {
    setError(null);
    setSentKey(null);
    setSelected((current) => (current === key ? null : key));
  }

  function send() {
    if (!selected) return;
    const key = selected;
    setError(null);
    startTransition(async () => {
      const result = await sendStatus(key, note);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setSentKey(key);
      setSelected(null);
      setNote("");
    });
  }

  return (
    <section className="paper p-5">
      <h2 className="font-display text-xl text-plum">Where are you at?</h2>
      <p className="mt-1 text-sm text-muted">
        Pick one and add a note if you like.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {STATUSES.map((item, index) => {
          const isSelected = selected === item.key;
          const isLonelyLast =
            STATUSES.length % 2 === 1 && index === STATUSES.length - 1;

          return (
            <button
              key={item.key}
              type="button"
              disabled={pending}
              onClick={() => pick(item.key)}
              data-selected={isSelected}
              className={`key flex items-center gap-2.5 px-3 py-3 text-left text-sm disabled:opacity-60 ${
                isLonelyLast ? "col-span-2" : ""
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: isSelected
                    ? "rgba(255,255,255,0.16)"
                    : `${item.tone}55`,
                }}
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
        {chosen && (
          <motion.div
            key="compose"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-5 flex flex-col gap-3 border-t border-line px-1 pb-1 pt-4">
              <div className="flex items-center gap-2.5 text-sm text-plum">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${chosen.tone}55` }}
                >
                  <StatusIcon status={chosen.key} size={15} />
                </span>
                {chosen.label}
              </div>

              <label className="flex flex-col gap-1.5 text-sm text-muted">
                A short note (optional)
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      send();
                    }
                  }}
                  enterKeyHint="send"
                  maxLength={140}
                  placeholder="Anything you'd like to add?"
                  className="well rounded-2xl px-4 py-3 text-base text-ink outline-none transition focus:ring-2 focus:ring-rose/40"
                />
              </label>

              <button
                type="button"
                disabled={pending}
                onClick={send}
                className="key-plum px-6 py-3.5 text-base font-medium disabled:opacity-60"
              >
                {pending ? "Sending..." : "Send status"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {sent && !chosen && (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-plum"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose text-cream">
              <Check size={14} strokeWidth={3} />
            </span>
            {sent.label} sent. {partnerName} will see it in the chat.
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}