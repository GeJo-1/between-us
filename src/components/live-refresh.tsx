"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["check_ins", "current_statuses", "morning_notes", "reminders"];

export function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    function refresh() {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    }

    const channel = supabase.channel("home-live");

    for (const table of TABLES) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        refresh
      );
    }

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        if (connectedBefore) refresh();
        connectedBefore = true;
      }
    });

    function onVisible() {
      if (document.visibilityState === "visible") refresh();
    }

    document.addEventListener("visibilitychange", onVisible);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 60000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}