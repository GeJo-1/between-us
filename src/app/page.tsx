import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMood } from "@/lib/moods";
import { timeAgo } from "@/lib/time";
import { CheckInCard } from "@/components/check-in-card";
import { EnergyDots } from "@/components/energy-dots";
import { MoodFaceFloat } from "@/components/mood-face";
import { Reveal } from "@/components/reveal";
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

  if (!user) redirect("/login");

  const { data: profiles } = await supabase
  .from("profiles")
  .select("id, display_name");

  const me = profiles?.find((p) => p.id === user.id);
  const partner = profiles?.find((p) => p.id !== user.id);

  const { data: theirs } = partner
    ? await supabase
        .from("check_ins")
        .select("mood, energy, note, created_at")
        .eq("user_id", partner.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const theirMood = theirs ? getMood(theirs.mood) : null;
  const partnerName = partner?.display_name ?? "your person";

  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date());

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <Reveal>
        <header>
          <p className="text-sm text-muted">{today}</p>
          <h1 className="font-display text-4xl leading-tight text-plum">
            {getGreeting()}, {me?.display_name ?? "love"}
          </h1>
        </header>
      </Reveal>

      <Reveal delay={0.1}>
        <section className="rounded-3xl border border-line bg-linear-to-br from-paper to-blush/50 p-6 shadow-[0_10px_30px_-12px_rgba(74,31,61,0.18)]">
          <p className="text-xs uppercase tracking-widest text-rose">
            {partnerName} today
          </p>

          {theirs && theirMood ? (
            <>
              <div className="mt-4 flex items-center gap-4">
                <MoodFaceFloat mood={theirs.mood} size={64} />
                <div>
                  <p className="font-display text-3xl text-plum">
                    {theirMood.label}
                  </p>
                  <p className="text-sm text-muted">
                    {timeAgo(theirs.created_at)}
                  </p>
                </div>
              </div>

              {theirs.energy && <EnergyDots level={theirs.energy} />}

              {theirs.note && (
                <p className="mt-4 font-hand text-2xl leading-snug text-ink">
                  {theirs.note}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-muted">
              {partnerName} hasn&apos;t checked in yet. No rush.
            </p>
          )}
        </section>
      </Reveal>

      <Reveal delay={0.2}>
        <CheckInCard partnerName={partnerName} />
      </Reveal>

      <Reveal delay={0.3} className="mt-auto">
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-line bg-paper px-6 py-3.5 text-sm text-muted transition active:scale-95"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </form>
      </Reveal>
    </main>
  );
}