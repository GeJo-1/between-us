"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { playChime, unlockAudio } from "@/lib/chime";

type Incoming = {
  id?: string;
  kind?: string;
  title?: string;
  body?: string | null;
  url?: string;
};

const seen = new Set<string>();

export function NotificationListener() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [toast, setToast] = useState<Incoming | null>(null);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    function handle(n: Incoming) {
      if (n.id) {
        if (seen.has(n.id)) return;
        seen.add(n.id);
      }
      if (document.visibilityState !== "visible") return;

      const onChat = (pathRef.current ?? "").startsWith("/chat");
      if (onChat && n.kind === "message") return;

      playChime();
      setToast(n);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setToast(null), 6000);
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || cancelled) return;
      channel = supabase
        .channel(`notify-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `recipient_id=eq.${user.id}`,
          },
          (payload) => handle(payload.new as Incoming)
        )
        .subscribe();
    });

    function onMessage(event: MessageEvent) {
      if (event.data?.type === "between-us-push") {
        handle(event.data.payload as Incoming);
      }
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onMessage);
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    return () => {
      cancelled = true;
      clearTimeout(hideTimer.current);
      if (channel) supabase.removeChannel(channel);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onMessage);
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  if (!toast) return null;

  return (
    <button
      type="button"
      onClick={() => {
        const url = toast.url ?? "/";
        setToast(null);
        router.push(url);
      }}
      className="paper fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-90 mx-auto flex max-w-md items-center gap-3 rounded-2xl! p-3 text-left shadow-lg"
    >
      <span className="chip-on flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
        <Bell size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-plum">
          {toast.title}
        </span>
        {toast.body && (
          <span className="block truncate text-xs text-muted">{toast.body}</span>
        )}
      </span>
    </button>
  );
}