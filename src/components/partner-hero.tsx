"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { MoodFace, moodTone } from "@/components/mood-face";
import { PartnerPresence } from "@/components/partner-presence";

type Props = {
  date: string;
  partnerName: string;
  mood: string | null;
  moodLabel: string | null;
  moodAgo: string | null;
  // Kept optional so older callers still compile. No longer shown here.
  greeting?: string;
  energy?: number | null;
  note?: string | null;
  status?: unknown;
};

export function PartnerHero({
  date,
  partnerName,
  mood,
  moodLabel,
  moodAgo,
}: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 110, damping: 14 });
  const sy = useSpring(y, { stiffness: 110, damping: 14 });

  const orbX = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const orbY = useTransform(sy, [-0.5, 0.5], [-10, 10]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const glowX = useTransform(sx, [-0.5, 0.5], [26, -26]);

  const tone = mood ? moodTone(mood) : "#b86a9c";

  function onMove(event: React.PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - rect.left) / rect.width - 0.5);
    y.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function reset() {
    x.set(0);
    y.set(0);
  }

  return (
    <section
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className="relative pb-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[32%] flex justify-center"
      >
        <motion.div style={{ x: glowX }}>
          <motion.div
            className="h-64 w-64 rounded-full blur-3xl"
            style={{ backgroundColor: tone }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.38 }}
            transition={{ duration: 1.2 }}
          />
        </motion.div>
      </div>

      <div className="relative px-5 pt-[max(1.5rem,env(safe-area-inset-top))] text-center">
      <p className="mx-auto w-fit rounded-full bg-canvas/10 px-4 py-1 text-xs uppercase tracking-[0.18em] text-canvas/70 ring-1 ring-canvas/15">
          {date}
        </p>

                <div
          className="relative mt-6 flex flex-col items-center"
          style={{ perspective: 900 }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[4.6rem] h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-canvas/15"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[4.6rem] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-canvas/10"
          />
          <motion.div style={{ x: orbX, y: orbY, rotateX, rotateY }}>
            <motion.div
              initial={{ y: 48, scale: 0.55, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.1 }}
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <MoodFace mood={mood} size={148} />
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            aria-hidden="true"
            className="mt-1 h-2.5 w-24 rounded-full bg-black/30 blur-[6px]"
            animate={{ scaleX: [1, 0.8, 1], opacity: [0.5, 0.28, 0.5] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          />

          {mood && moodLabel ? (
            <>
              <p className="mt-4 text-sm text-canvas/60">
                {partnerName} is feeling
              </p>
              <p className="font-display text-4xl leading-tight text-canvas">
                {moodLabel}
              </p>
              {moodAgo && (
                <p className="mt-1 text-sm text-canvas/50">{moodAgo}</p>
              )}
            </>
          ) : (
            <>
              <p className="mt-4 font-display text-3xl leading-tight text-canvas">
                {partnerName}
              </p>
              <p className="mt-1 text-canvas/60">
                Hasn&apos;t checked in yet. No rush.
              </p>
            </>
                    )}

          <PartnerPresence />
        </div>
      </div>
    </section>
  );
}