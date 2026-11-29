import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

const timeZone = "Africa/Accra";

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hour12: false,
      timeZone,
    }).format(new Date())
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");

  const me = profiles?.find((p) => p.id === user?.id);
  const partner = profiles?.find((p) => p.id !== user?.id);

  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date());

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <header>
        <p className="text-sm text-muted">{today}</p>
        <h1 className="font-display text-4xl leading-tight text-plum">
          {getGreeting()}, {me?.display_name ?? "love"}
        </h1>
      </header>

      <section className="rounded-3xl border border-line bg-paper p-6 shadow-sm">
        <p className="text-xs uppercase tracking-widest text-rose">
          Your space
        </p>
        <p className="mt-3 font-display text-2xl text-plum">
          You and {partner?.display_name ?? "your person"}
        </p>
        <p className="mt-2 text-sm text-muted">
          Everything in here is private to the two of you.
        </p>
      </section>

      <form action={signOut} className="mt-auto">
        <button
          type="submit"
          className="w-full rounded-full border border-line bg-paper px-6 py-3.5 text-sm text-muted transition active:scale-95"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}