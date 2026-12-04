import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  CircleHelp,
  Gem,
  ListChecks,
  LogOut,
  Mail,
  Paperclip,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { getTheme } from "@/lib/theme-server";
import { ThemePicker } from "@/components/theme-picker";
import { LiveClock } from "@/components/live-clock";
import { PresenceSettings } from "@/components/presence-settings";

const SHORTCUTS: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { href: "/questions", label: "Question of the day", hint: "One a day, answered together", icon: Sparkles },
  { href: "/jar", label: "Appreciation Jar", hint: "Little things worth keeping", icon: Gem },
  { href: "/bucket", label: "Bucket List", hint: "Things to do together", icon: ListChecks },
  { href: "/letters", label: "Open When Letters", hint: "Longer letters for the right moment", icon: Mail },
  { href: "/saved", label: "Links & Files", hint: "Documents, links and addresses", icon: Paperclip },
  { href: "/notifications", label: "Notifications", hint: "Alerts, quiet hours and history", icon: Bell },
  { href: "/guide", label: "Guide", hint: "Where to find things and what they do", icon: CircleHelp },
];

function Avatar({ name, size }: { name: string; size: "lg" | "sm" }) {
  const dimensions = size === "lg" ? "h-14 w-14 text-xl" : "h-10 w-10 text-base";

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#d98593] to-plum font-display text-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_12px_-4px_rgba(74,31,61,0.5)] ${dimensions}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default async function MorePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

    const theme = await getTheme();

  const { data: presenceRow } = await supabase
    .from("user_presence")
    .select("show_presence")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");

  const { data: space } = await supabase
    .from("spaces")
    .select("name, timezone")
    .maybeSingle();

  const me = profiles?.find((p) => p.id === user.id);
  const partner = profiles?.find((p) => p.id !== user.id);
  const myName = me?.display_name ?? "You";

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 pb-32 pt-[max(2rem,env(safe-area-inset-top))] md:pt-10">
      <header>
        <h1 className="font-display text-3xl text-canvas">More</h1>
        <p className="mt-1 text-sm text-canvas/60">
          Your account, your look and your space.
        </p>
      </header>

      <section className="paper flex items-center gap-4 p-5">
        <Avatar name={myName} size="lg" />
        <div className="min-w-0">
          <p className="font-display text-xl text-plum">{myName}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
      </section>

            <section className="paper p-2">
        <h2 className="px-3 pb-1 pt-3 font-display text-xl text-plum">Our things</h2>
        <ul>
          {SHORTCUTS.map(({ href, label, hint, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex items-center gap-3 rounded-2xl px-3 py-3 transition active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blush text-plum">
                  <Icon size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{label}</span>
                  <span className="block truncate text-xs text-muted">{hint}</span>
                </span>
                <ChevronRight size={16} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="paper p-5">
        <h2 className="font-display text-xl text-plum">Appearance</h2>
        <p className="mt-1 text-sm text-muted">
          Saved on this phone, so each of you can pick your own.
        </p>
        <div className="mt-4">
          <ThemePicker current={theme} />
        </div>
      </section>

      <section className="paper p-5">
        <h2 className="font-display text-xl text-plum">
          {space?.name ?? "Between Us"}
        </h2>
        <p className="mt-1 text-sm text-muted">Private to just us.</p>

        <ul className="mt-4 flex flex-col gap-3">
          <li className="flex items-center gap-3">
            <Avatar name={myName} size="sm" />
            <span className="text-sm text-ink">{myName} (you)</span>
          </li>
          {partner && (
            <li className="flex items-center gap-3">
              <Avatar name={partner.display_name} size="sm" />
              <span className="text-sm text-ink">{partner.display_name}</span>
            </li>
          )}
        </ul>

                <LiveClock timeZone={space?.timezone ?? "Africa/Accra"} />
      </section>

            <PresenceSettings initial={presenceRow?.show_presence ?? true} />

      <form action={signOut} className="mt-2">
        <button
          type="submit"
          className="key flex w-full items-center justify-center gap-2 py-3.5 text-sm"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </form>
    </main>
  );
}