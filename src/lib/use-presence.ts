"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { dayLabel, timeLabel } from "@/lib/chat";

const ONLINE_MS = 75_000;

export function presenceLabel(lastSeen: number, now: number) {
  const ago = now - lastSeen;
  if (ago < ONLINE_MS) return "Active now";

  const minutes = Math.round(ago / 60000);
  if (minutes < 60) return `Active ${minutes} min ago`;

  const iso = new Date(lastSeen).toISOString();
  const day = dayLabel(iso, now);
  const time = timeLabel(iso);

  if (day === "Today") return `Last seen today at ${time}`;
  if (day === "Yesterday") return `Last seen yesterday at ${time}`;
  return `Last seen ${day}`;
}

export function usePartnerPresence() {
  const [lastSeen, setLastSeen] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let meId: string | null = null;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      if (!meId) return;
      const { data } = await supabase
        .from("user_presence")
        .select("last_seen_at")
        .neq("user_id", meId)
        .maybeSingle();

      if (!cancelled) {
        setLastSeen(data?.last_seen_at ? Date.parse(data.last_seen_at) : null);
      }
    }

    function tick() {
      setNow(Date.now());
    }

    const first = setTimeout(tick, 0);
    const clock = setInterval(tick, 20000);
    const reload = setInterval(() => void load(), 60000);

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || cancelled) return;
      meId = user.id;
      void load();

      channel = supabase
        .channel(`presence-${user.id}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "user_presence" },
          (payload) => {
            const row = payload.new as { user_id?: string; last_seen_at?: string };
            if (row.user_id && row.user_id !== meId && row.last_seen_at) {
              setLastSeen(Date.parse(row.last_seen_at));
            }
          }
        )
        .subscribe();
    });

    function onVisible() {
      if (document.visibilityState === "visible") {
        tick();
        void load();
      }
    }

    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(clock);
      clearInterval(reload);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  if (lastSeen === null || now === 0) {
    return { online: false, label: null as string | null };
  }

  return { online: now - lastSeen < ONLINE_MS, label: presenceLabel(lastSeen, now) };
}