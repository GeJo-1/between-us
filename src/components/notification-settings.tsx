"use client";

import { useEffect, useState, useTransition } from "react";
import { BellOff, BellRing, Moon, Send, Volume2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { urlBase64ToUint8Array } from "@/lib/push";
import { playChime, unlockAudio } from "@/lib/chime";
import { sendTestNotification } from "@/app/notification-actions";

type Prefs = { quiet_enabled: boolean; quiet_start: string; quiet_end: string };
type Status =
  | "checking"
  | "unsupported"
  | "needs-install"
  | "blocked"
  | "off"
  | "on";

const field =
  "min-w-0 flex-1 rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

export function NotificationSettings({ initial }: { initial: Prefs }) {
  const [status, setStatus] = useState<Status>("checking");
  const [prefs, setPrefs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    async function check() {
      await Promise.resolve();
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true;

      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (!cancelled) setStatus(ios && !standalone ? "needs-install" : "unsupported");
        return;
      }

      if (Notification.permission === "denied") {
        if (!cancelled) setStatus("blocked");
        return;
      }

      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (!cancelled) {
        setStatus(sub && Notification.permission === "granted" ? "on" : "off");
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    unlockAudio();
    setBusy(true);
    setMessage(null);

    try {
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("Alerts aren't set up on this site yet.");

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "off");
        return;
      }

      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        }));

      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("This device didn't give us what we need.");
      }

      const { error } = await createClient()
        .from("push_subscriptions")
        .upsert(
          {
            endpoint: json.endpoint,
            p256dh_key: json.keys.p256dh,
            auth_key: json.keys.auth,
            user_agent: navigator.userAgent.slice(0, 200),
          },
          { onConflict: "endpoint" }
        );

      if (error) throw new Error("Couldn't save this device. Try again.");
      setStatus("on");
      setMessage("Alerts are on for this device.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        await createClient()
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", endpoint);
      }
      setStatus("off");
    } finally {
      setBusy(false);
    }
  }

  function savePrefs(next: Prefs) {
    setPrefs(next);
    startTransition(async () => {
      const { error } = await createClient()
        .from("notification_prefs")
        .upsert({ ...next }, { onConflict: "user_id" });
      if (error) setMessage("Couldn't save that.");
    });
  }

  function sendTest() {
    unlockAudio();
    setMessage(null);
    startTransition(async () => {
      const result = await sendTestNotification();
      setMessage(
        "error" in result
          ? result.error
          : "Sent. With this page open you'll hear the chime. Lock your phone and send another to hear the system sound."
      );
    });
  }

  const statusText: Record<Status, string> = {
    checking: "Checking this device...",
    unsupported: "This browser can't receive alerts.",
    "needs-install":
      "On iPhone, add Between Us to your Home Screen first, then open it from there.",
    blocked:
      "Alerts are blocked for this site. Allow notifications in your phone or browser settings, then come back.",
    off: "Alerts are off on this device.",
    on: "Alerts are on for this device.",
  };

  return (
    <section className="paper p-5">
      <h2 className="font-display text-xl text-plum">Alerts</h2>
      <p className="mt-1 text-sm text-muted">{statusText[status]}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {status === "off" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void enable()}
            className="chip-on flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium disabled:opacity-50"
          >
            <BellRing size={15} />
            Turn on alerts
          </button>
        )}

        {status === "on" && (
          <>
            <button
              type="button"
              onClick={sendTest}
              className="chip-on flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium"
            >
              <Send size={15} />
              Send a test
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void disable()}
              className="well flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm text-plum disabled:opacity-50"
            >
              <BellOff size={15} />
              Turn off
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            unlockAudio();
            playChime();
          }}
          className="well flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm text-plum"
        >
          <Volume2 size={15} />
          Hear the chime
        </button>
      </div>

      {message && <p className="mt-3 text-sm text-plum">{message}</p>}

      <div className="mt-6 border-t border-line pt-4">
        <label className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm text-ink">
            <Moon size={15} />
            Quiet hours
          </span>
          <input
            type="checkbox"
            checked={prefs.quiet_enabled}
            onChange={(event) =>
              savePrefs({ ...prefs, quiet_enabled: event.target.checked })
            }
            className="h-5 w-5 accent-rose"
          />
        </label>

        {prefs.quiet_enabled && (
          <div className="mt-3 flex items-center gap-2">
            <input
              type="time"
              value={prefs.quiet_start.slice(0, 5)}
              onChange={(event) =>
                savePrefs({ ...prefs, quiet_start: event.target.value })
              }
              className={field}
            />
            <span className="text-xs text-muted">to</span>
            <input
              type="time"
              value={prefs.quiet_end.slice(0, 5)}
              onChange={(event) =>
                savePrefs({ ...prefs, quiet_end: event.target.value })
              }
              className={field}
            />
          </div>
        )}

        <p className="mt-2 text-xs text-muted">
          During quiet hours nothing buzzes your phone. Alerts still wait in the
          list.
        </p>
      </div>
    </section>
  );
}