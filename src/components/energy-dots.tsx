"use client";

import { motion } from "motion/react";

export function EnergyDots({
  level,
  onCanvas = false,
}: {
  level: number;
  onCanvas?: boolean;
}) {
  return (
    <div
      className="mt-4 flex items-center gap-2"
      role="img"
      aria-label={`Energy ${level} out of 5`}
    >
      <span className={`text-xs ${onCanvas ? "text-canvas/60" : "text-muted"}`}>
        Energy
      </span>
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.span
          key={n}
          className={`h-2.5 w-2.5 rounded-full ${
            n <= level ? "bg-rose" : onCanvas ? "bg-canvas/20" : "bg-line"
          }`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 18,
            delay: 0.3 + n * 0.07,
          }}
        />
      ))}
    </div>
  );
}