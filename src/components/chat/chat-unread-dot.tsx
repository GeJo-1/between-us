"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";

export function ChatUnreadDot({
  chatPath = "/chat",
  className = "absolute -right-1 -top-1",
}: {
  chatPath?: string;
  className?: string;
}) {
  const pathname = usePathname() ?? "";
  const onChat = pathname === chatPath || pathname.startsWith(`${chatPath}/`);
  const [unread, setUnread] = useState(false);
  const onChatRef = useRef(onChat);

  useEffect(() => {
    onChatRef.current = onChat;
  }, [onChat]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function check() {
      if (onChatRef.current && document.visibilityState === "visible") {
        await supabase.rpc("mark_chat_read");
        if (!cancelled) setUnread(false);
        return;
      }

      const { data } = await supabase.rpc("chat_has_unread");
      if (!cancelled) setUnread(data === true);
    }

    void check();

    const channel = supabase
      .channel("chat-unread")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => void check()
      )
      .subscribe();

    function onVisible() {
      if (document.visibilityState === "visible") void check();
    }

    document.addEventListener("visibilitychange", onVisible);
    const interval = setInterval(() => void check(), 60000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (onChat) {
      const supabase = createClient();
      void supabase.rpc("mark_chat_read").then(() => setUnread(false));
    }
  }, [onChat]);

  if (!unread || onChat) return null;

  return (
    <motion.span
      role="status"
      aria-label="Unread messages"
      className={`${className} h-3 w-3 rounded-full bg-rose ring-2 ring-canvas`}
      initial={{ scale: 0 }}
      animate={{ scale: [1, 1.25, 1] }}
      transition={{ duration: 1.8, repeat: Infinity }}
    />
  );
}