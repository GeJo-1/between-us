"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { AFFECTIONS } from "@/lib/affection";
import { AffectionIcon } from "@/components/affection-icon";
import { sendAffection } from "@/app/actions";

export function AffectionCard({ partnerName }: { partnerName: string }) {
  const [pending, startTransition] = useTransition();
  const [last, setLast] = useState<{ kind: string; id: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function send(kind: string) {
    setError(null);
    startTransition(async () => {
      const result = await sendAffection(kind);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setLast({ kind, id: result.id });
    });
  }

  return (
    <section className="paper overflow-hidden py-5">
      <div className="px-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Quick signals
        </p>
        <h2 className="font-display text-2xl text-plum">Send something small</h2>
        <p className="mt-1 text-sm text-muted">No reply needed. Swipe for more.</p>
      </div>

      <div className="scrollbar-none fade-end -mt-5 flex snap-x gap-3 overflow-x-auto px-5 pb-3 pt-[4.25rem]">
        {AFFECTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={pending}
            onClick={() => send(item.key)}
            style={{ "--tone": item.tone } as React.CSSProperties}
            className="signal relative flex w-[5.6rem] shrink-0 snap-start flex-col items-center gap-2 px-2 pb-3 pt-4 text-center text-xs leading-tight text-ink disabled:opacity-60"
          >
            {last?.kind === item.key && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-2 flex justify-center"
              >
                <motion.span
                  key={last.id}
                  style={{ color: item.tone }}
                  initial={{ opacity: 1, y: 0, scale: 1 }}
                  animate={{ opacity: 0, y: -34, scale: 1.5 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                >
                  <AffectionIcon kind={item.key} size={22} />
                </motion.span>
              </span>
            )}
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-plum"
              style={{ boxShadow: `0 0 0 2px ${item.tone}` }}
            >
              <AffectionIcon kind={item.key} size={19} />
            </span>
            {item.label}
          </button>
        ))}
      </div>

      <div className="px-5">
        {error && (
          <p role="alert" className="mt-1 text-sm text-rose">
            {error}
          </p>
        )}

        <AnimatePresence mode="wait">
          {last && (
            <motion.div
              key={last.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 flex items-center gap-2 border-t border-line pt-4 text-sm text-plum"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose text-cream">
                <Check size={14} strokeWidth={3} />
              </span>
              On its way to {partnerName}.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}