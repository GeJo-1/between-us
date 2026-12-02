import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { NotificationSettings } from "@/components/notification-settings";
import { MarkNotificationsRead } from "@/components/mark-notifications-read";

type Row = {
  id: string;
  title: string;
  body: string | null;
  url: string;
  read_at: string | null;
  created_at: string;
};

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: prefs }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, title, body, url, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("notification_prefs")
      .select("quiet_enabled, quiet_start, quiet_end")
      .maybeSingle(),
  ]);

  const rows = (data ?? []) as Row[];
  const hasUnread = rows.some((r) => !r.read_at);

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["notifications"]} />
        <MarkNotificationsRead hasUnread={hasUnread} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            What you missed
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Notifications
          </h1>
        </header>

        <div className="mt-5">
          <NotificationSettings
            initial={{
              quiet_enabled: prefs?.quiet_enabled ?? false,
              quiet_start: String(prefs?.quiet_start ?? "22:00:00"),
              quiet_end: String(prefs?.quiet_end ?? "07:00:00"),
            }}
          />
        </div>

        {rows.length === 0 ? (
          <div className="mt-12 flex flex-col items-center text-center">
            <span className="chat-heart flex h-14 w-14 items-center justify-center rounded-full">
              <Bell size={24} />
            </span>
            <p className="mt-4 font-display text-2xl text-canvas">All quiet.</p>
          </div>
        ) : (
          <ul className="mt-5 flex flex-col gap-2.5">
            {rows.map((row) => (
              <li key={row.id}>
                <Link
                  href={row.url}
                  className="paper relative block p-4 transition active:scale-[0.98]"
                >
                  {!row.read_at && (
                    <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-rose" />
                  )}
                  <p className="pr-5 text-sm font-medium text-plum">{row.title}</p>
                  {row.body && (
                    <p className="mt-0.5 line-clamp-2 wrap-break-word text-sm text-ink">
                      {row.body}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs text-muted">
                    {formatWhen(row.created_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}