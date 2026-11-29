"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Heart, PenLine } from "lucide-react";
import { MOODS } from "@/lib/moods";
import { MoodFace } from "@/components/mood-face";
import { addCheckInDetails, sendCheckIn } from "@/app/actions";

function HeartBurst() {
  const offsets = [-34, -20, -7, 7, 20, 34];

  return (
    <span className="pointer-events-none absolute left-3 top-3" aria-hidden="true">
      {offsets.map((x, i) => (
        <motion.span
          key={x}
          className="absolute text-rose"
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0], x, y: -40 - (i % 3) * 14, scale: 1 }}
          transition={{ duration: 1.1, delay: i * 0.05, ease: "easeOut" }}
        >
          <Heart size={12} fill="currentColor" />
        </motion.span>
      ))}
    </span>
  );
}

export function CheckInCard({ partnerName }: { partnerName: string }) {
  const [pending, startTransition] = useTransition();
  const [sentId, setSentId] = useState<string | null>(null);
  const [sentMood, setSentMood] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [detailsSaved, setDetailsSaved] = useState(false);
  const [energy, setEnergy] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function pickMood(key: string) {
    setError(null);
    startTransition(async () => {
      const result = await sendCheckIn(key);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setSentId(result.id);
      setSentMood(key);
      setShowDetails(false);
      setDetailsSaved(false);
      setEnergy(null);
      setNote("");
    });
  }

  function saveDetails() {
    if (!sentId) return;
    setError(null);
    startTransition(async () => {
      const result = await addCheckInDetails(sentId, energy, note);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setDetailsSaved(true);
      setShowDetails(false);
    });
  }

  return (
    <section className="rounded-3xl border border-line bg-paper p-5 shadow-[0_10px_30px_-12px_rgba(74,31,61,0.18)]">
      <h2 className="font-display text-xl text-plum">How are you today?</h2>
      <p className="mt-1 text-sm text-muted">One tap and it&apos;s sent.</p>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {MOODS.map((mood) => {
          const selected = sentMood === mood.key;
          return (
            <motion.button
              key={mood.key}
              type="button"
              disabled={pending}
              onClick={() => pickMood(mood.key)}
              whileTap={{ scale: 0.9 }}
              whileHover={{ y: -2 }}
              className={`relative flex flex-col items-center gap-1.5 rounded-2xl bg-blush px-2 pb-2.5 pt-3 text-xs transition-colors disabled:opacity-60 ${
                selected ? "text-cream" : "text-plum"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="mood-selected"
                  className="absolute inset-0 rounded-2xl bg-plum"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <motion.span
                className="relative"
                animate={{ scale: selected ? 1.15 : 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                <MoodFace mood={mood.key} size={40} />
              </motion.span>
              <span className="relative">{mood.label}</span>
            </motion.button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}

      {sentId && (
        <motion.div
          key={sentId}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mt-4 border-t border-line pt-4"
        >
          <HeartBurst />

          <div className="flex items-center gap-2 text-sm text-plum">
            <motion.span
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 14 }}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-rose text-cream"
            >
              <Check size={14} strokeWidth={3} />
            </motion.span>
            Sent. {partnerName} will see it.
          </div>

          {detailsSaved && (
            <p className="mt-2 text-sm text-muted">Your extra details are in too.</p>
          )}

          {!detailsSaved && !showDetails && (
            <button
              type="button"
              onClick={() => setShowDetails(true)}
              className="mt-3 flex items-center gap-1.5 text-sm text-rose"
            >
              <PenLine size={15} />
              Add a few words
            </button>
          )}

          <AnimatePresence initial={false}>
            {showDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-4 px-1 pb-1 pt-4">
                  <div>
                    <p className="text-sm text-muted">Energy (optional)</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-muted">Drained</span>
                      {[1, 2, 3, 4, 5].map((level) => (
                        <motion.button
                          key={level}
                          type="button"
                          aria-label={`Energy ${level} out of 5`}
                          aria-pressed={energy === level}
                          whileTap={{ scale: 0.85 }}
                          onClick={() => setEnergy(energy === level ? null : level)}
                          className={`h-9 w-9 rounded-full border text-sm transition-colors ${
                            energy !== null && level <= energy
                              ? "border-rose bg-rose text-cream"
                              : "border-line bg-paper text-muted"
                          }`}
                        >
                          {level}
                        </motion.button>
                      ))}
                      <span className="text-xs text-muted">Full</span>
                    </div>
                  </div>

                  <label className="flex flex-col gap-1.5 text-sm text-muted">
                    A few words (optional)
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      maxLength={500}
                      rows={3}
                      className="rounded-2xl border border-line bg-paper px-4 py-3 text-base text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20"
                    />
                  </label>

                  <motion.button
                    type="button"
                    disabled={pending}
                    onClick={saveDetails}
                    whileTap={{ scale: 0.97 }}
                    className="rounded-full bg-plum px-6 py-3.5 text-base font-medium text-cream disabled:opacity-60"
                  >
                    {pending ? "Saving..." : "Save"}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}