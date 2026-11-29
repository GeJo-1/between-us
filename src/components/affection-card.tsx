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
    <section className="paper p-5">
      <h2 className="font-display text-xl text-plum">Send something small</h2>
      <p className="mt-1 text-sm text-muted">No reply needed.</p>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {AFFECTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={pending}
            onClick={() => send(item.key)}
            className="key relative flex flex-col items-center gap-2 px-2 pb-3 pt-3.5 text-center text-xs leading-tight disabled:opacity-60"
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
                  animate={{ opacity: 0, y: -48, scale: 1.7 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                >
                  <AffectionIcon kind={item.key} size={22} />
                </motion.span>
              </span>
            )}
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: `${item.tone}55` }}
            >
              <AffectionIcon kind={item.key} size={19} />
            </span>
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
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
            className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-plum"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose text-cream">
              <Check size={14} strokeWidth={3} />
            </span>
            On its way to {partnerName}.
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}