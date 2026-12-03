"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";

export const NOTES_DOT_COLOR = "#f5a524";
export const ALBUM_DOT_COLOR = "#14b8a6";

function Dot({
  color,
  label,
  className,
}: {
  color: string;
  label: string;
  className: string;
}) {
  return (
    <motion.span
      role="status"
      aria-label={label}
      className={`${className} h-3 w-3 rounded-full ring-2 ring-canvas`}
      style={{ backgroundColor: color }}
      initial={{ scale: 0 }}
      animate={{ scale: [1, 1.25, 1] }}
      transition={{ duration: 1.8, repeat: Infinity }}
    />
  );
}

export function NotesUnreadDot({
  className = "absolute -right-1.5 -top-1",
}: {
  className?: string;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function check() {
      const { data } = await supabase.rpc("notes_unread_count");
      if (!cancelled) setCount(typeof data === "number" ? data : 0);
    }

    void check();

    const channel = supabase
      .channel("nav-notes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notes" },
        () => void check()
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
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

  if (count <= 0) return null;

  return (
    <Dot color={NOTES_DOT_COLOR} label="Unread notes" className={className} />
  );
}

export function AlbumUnreadDot({
  albumPath = "/album",
  className = "absolute -right-1.5 -top-1",
}: {
  albumPath?: string;
  className?: string;
}) {
  const pathname = usePathname() ?? "";
  const onAlbum =
    pathname === albumPath || pathname.startsWith(`${albumPath}/`);
  const [unread, setUnread] = useState(false);
  const onAlbumRef = useRef(onAlbum);

  useEffect(() => {
    onAlbumRef.current = onAlbum;
  }, [onAlbum]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function check() {
      if (onAlbumRef.current && document.visibilityState === "visible") {
        await supabase.rpc("mark_album_seen");
        if (!cancelled) setUnread(false);
        return;
      }

      const { data } = await supabase.rpc("album_has_unread");
      if (!cancelled) setUnread(data === true);
    }

    void check();

    const channel = supabase
      .channel("nav-album")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "album_posts" },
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
    if (!onAlbum) return;
    void createClient()
      .rpc("mark_album_seen")
      .then(() => setUnread(false));
  }, [onAlbum]);

  if (!unread || onAlbum) return null;

  return (
    <Dot color={ALBUM_DOT_COLOR} label="New album posts" className={className} />
  );
}