"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const HOME_TABLES = [
  "check_ins",
  "current_statuses",
  "morning_notes",
  "reminders",
  "notifications",
  "question_answers",
  "appreciation_notes",
  "bucket_items",
  "letters",
];

export function LiveRefresh({ tables = HOME_TABLES }: { tables?: string[] }) {
  const router = useRouter();
  const key = tables.join(",");

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    function refresh() {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    }

    const channel = supabase.channel(`live-${key}`);

    for (const table of key.split(",")) {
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
  }, [router, key]);

  return null;
}