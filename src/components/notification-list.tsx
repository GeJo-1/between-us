"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  url: string;
  unread: boolean;
  when: string;
};

export function NotificationList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [gone, setGone] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = items.filter((item) => !gone.includes(item.id));

  async function removeOne(id: string) {
    setError(null);
    setGone((list) => [...list, id]);

    const { error: failed } = await createClient()
      .from("notifications")
      .delete()
      .eq("id", id);

    if (failed) {
      setGone((list) => list.filter((x) => x !== id));
      setError("Couldn't clear that. Try again.");
      return;
    }
    router.refresh();
  }

  async function clearAll() {
    setError(null);
    setConfirming(false);
    const ids = visible.map((item) => item.id);
    setGone((list) => [...list, ...ids]);

    const { error: failed } = await createClient()
      .from("notifications")
      .delete()
      .not("id", "is", null);

    if (failed) {
      setGone((list) => list.filter((x) => !ids.includes(x)));
      setError("Couldn't clear them. Try again.");
      return;
    }
    router.refresh();
  }

  if (visible.length === 0) {
    return (
      <div className="mt-12 flex flex-col items-center text-center">
        <span className="chat-heart flex h-14 w-14 items-center justify-center rounded-full">
          <Bell size={24} />
        </span>
        <p className="mt-4 font-display text-2xl text-canvas">All quiet.</p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-rose">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5">
      <div className="flex items-center justify-end">
        {confirming ? (
          <span className="flex items-center gap-2 text-sm text-canvas">
            Clear all notifications?
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full px-3 py-1.5 text-canvas/70"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void clearAll()}
              className="chip-on rounded-full px-3 py-1.5 font-medium"
            >
              Clear all
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1.5 rounded-full bg-canvas/10 px-3.5 py-1.5 text-xs text-canvas ring-1 ring-canvas/20 transition active:scale-95"
          >
            <Trash2 size={13} />
            Clear all
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}

      <ul className="mt-3 flex flex-col gap-2.5">
        {visible.map((item) => (
          <li key={item.id} className="relative">
            <Link
              href={item.url}
              className="paper block p-4 pr-12 transition active:scale-[0.98]"
            >
              <p className="flex items-center gap-2 text-sm font-medium text-plum">
                {item.unread && (
                  <span
                    aria-label="Unread"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose"
                  />
                )}
                <span className="min-w-0 wrap-break-word">{item.title}</span>
              </p>
              {item.body && (
                <p className="mt-0.5 line-clamp-2 wrap-break-word text-sm text-ink">
                  {item.body}
                </p>
              )}
              <p className="mt-1.5 text-xs text-muted">{item.when}</p>
            </Link>

            <button
              type="button"
              aria-label={`Clear "${item.title}"`}
              onClick={() => void removeOne(item.id)}
              className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full text-muted transition active:scale-90"
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}