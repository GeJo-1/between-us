"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export function BadgeSync() {
  useEffect(() => {
    const nav = navigator as BadgeNavigator;
    if (!nav.setAppBadge) return;

    const supabase = createClient();
    let cancelled = false;

    async function sync() {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);

      if (cancelled) return;

      try {
        if (count && count > 0) await nav.setAppBadge?.(count);
        else await nav.clearAppBadge?.();
      } catch {
        // badges are optional
      }
    }

    void sync();

    const channel = supabase
      .channel("badge-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => void sync()
      )
      .subscribe();

    function onVisible() {
      if (document.visibilityState === "visible") void sync();
    }

    document.addEventListener("visibilitychange", onVisible);
    const interval = setInterval(() => void sync(), 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, []);

  return null;
}