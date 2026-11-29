"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { EnergyDots } from "@/components/energy-dots";
import { MoodFace, moodTone } from "@/components/mood-face";
import { StatusIcon } from "@/components/status-icon";

type HeroStatus = {
  key: string;
  label: string;
  tone: string;
  note: string | null;
  until: string;
};

type Props = {
  date: string;
  greeting: string;
  partnerName: string;
  mood: string | null;
  moodLabel: string | null;
  moodAgo: string | null;
  energy: number | null;
  note: string | null;
  status: HeroStatus | null;
};

export function PartnerHero({
  date,
  greeting,
  partnerName,
  mood,
  moodLabel,
  moodAgo,
  energy,
  note,
  status,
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
  const free = status?.key === "free_to_talk";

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
      className="hero relative overflow-hidden rounded-b-[2.5rem] pb-16 md:rounded-t-[2.5rem]"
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
        <p className="text-sm text-cream/60">{date}</p>
        <h1 className="mt-1 font-display text-3xl leading-tight text-cream">
          {greeting}
        </h1>

        <div
          className="mt-6 flex flex-col items-center"
          style={{ perspective: 900 }}
        >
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
            className="mt-1 h-2.5 w-24 rounded-full bg-black/35 blur-[6px]"
            animate={{ scaleX: [1, 0.8, 1], opacity: [0.5, 0.28, 0.5] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          />

          {mood && moodLabel ? (
            <>
              <p className="mt-4 text-sm text-cream/60">
                {partnerName} is feeling
              </p>
              <p className="font-display text-4xl leading-tight text-cream">
                {moodLabel}
              </p>
              {moodAgo && (
                <p className="mt-1 text-sm text-cream/50">{moodAgo}</p>
              )}
              {energy && <EnergyDots level={energy} dark />}
              {note && (
                <p className="mt-4 max-w-xs font-hand text-3xl leading-snug text-cream/90">
                  {note}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="mt-4 font-display text-3xl leading-tight text-cream">
                {partnerName}
              </p>
              <p className="mt-1 text-cream/60">
                Hasn&apos;t checked in yet. No rush.
              </p>
            </>
          )}

          {status && (
            <div className="mt-5 flex max-w-full items-center gap-3 rounded-full bg-white/10 py-2 pl-2 pr-5 text-left ring-1 ring-white/15">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                {free && (
                  <motion.span
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: status.tone }}
                    animate={{ scale: [1, 1.7], opacity: [0.5, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <span
                  className="relative flex h-9 w-9 items-center justify-center rounded-full text-plum-deep"
                  style={{ backgroundColor: status.tone }}
                >
                  <StatusIcon status={status.key} size={18} />
                </span>
              </span>
              <span className="min-w-0 text-sm text-cream">
                {status.label} until {status.until}
                {status.note && (
                  <span className="block font-hand text-xl leading-tight text-cream/80">
                    {status.note}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}