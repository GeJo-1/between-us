"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function PresenceSettings({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function change(next: boolean) {
    setError(null);
    setOn(next);

    const { error: failed } = await createClient()
      .from("user_presence")
      .upsert({ show_presence: next }, { onConflict: "user_id" });

    if (failed) {
      setOn(!next);
      setError("Couldn't save that. Try again.");
    }
  }

  return (
    <section className="paper p-5">
      <h2 className="font-display text-xl text-plum">Activity status</h2>

      <label className="mt-3 flex items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-sm text-ink">Show when I&apos;m active</span>
          <span className="mt-0.5 block text-xs text-muted">
            If you turn this off, you won&apos;t see when the other person is
            active either.
          </span>
        </span>
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => void change(event.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-rose"
        />
      </label>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}
    </section>
  );
}