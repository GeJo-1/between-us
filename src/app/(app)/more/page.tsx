import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { getTheme } from "@/lib/theme-server";
import { ThemePicker } from "@/components/theme-picker";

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
        <p className="mt-1 text-sm text-muted">Private to the two of you.</p>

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

        {space?.timezone && (
          <p className="mt-4 border-t border-line pt-4 text-sm text-muted">
            Times shown in {space.timezone.replace("_", " ")}
          </p>
        )}
      </section>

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