"use client";

import { usePartnerPresence } from "@/lib/use-presence";

export function PartnerPresence() {
  const { online, label } = usePartnerPresence();
  if (!label) return null;

  return (
    <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-canvas/70">
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          online ? "animate-pulse bg-emerald-400" : "bg-canvas/30"
        }`}
      />
      {label}
    </p>
  );
}