"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function MarkNotificationsRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (!hasUnread) return;
    const id = setTimeout(() => {
      void createClient()
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .is("read_at", null);
    }, 1500);
    return () => clearTimeout(id);
  }, [hasUnread]);

  return null;
}