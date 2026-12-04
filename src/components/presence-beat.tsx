"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function PresenceBeat() {
  useEffect(() => {
    const supabase = createClient();

    function beat() {
      if (document.visibilityState === "visible") {
        void supabase.rpc("touch_presence");
      }
    }

    beat();
    const interval = setInterval(beat, 30000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("focus", beat);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", beat);
      window.removeEventListener("focus", beat);
    };
  }, []);

  return null;
}