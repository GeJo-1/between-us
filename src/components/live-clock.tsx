"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function format(now: number, timeZone: string) {
  try {
    const time = new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone,
    })
      .format(new Date(now))
      .toLowerCase();

    const day = new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone,
    }).format(new Date(now));

    return { time, day };
  } catch {
    return null;
  }
}

export function LiveClock({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, []);

  const shown = now === null ? null : format(now, timeZone);

  return (
    <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blush text-plum">
        <Clock size={19} />
      </span>
      <div className="min-w-0">
        <p className="font-display text-2xl leading-tight text-plum">
          {shown ? shown.time : "--:--"}
        </p>
        <p className="text-xs text-muted">
          {shown ? `${shown.day} · ` : ""}
          {timeZone.replace("_", " ")}
        </p>
      </div>
    </div>
  );
}