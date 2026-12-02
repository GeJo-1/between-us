import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { NotificationSettings } from "@/components/notification-settings";
import { MarkNotificationsRead } from "@/components/mark-notifications-read";
import { NotificationList } from "@/components/notification-list";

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

        <NotificationList
          items={rows.map((row) => ({
            id: row.id,
            title: row.title,
            body: row.body,
            url: row.url,
            unread: !row.read_at,
            when: formatWhen(row.created_at),
          }))}
        />
      </div>
    </div>
  );
}