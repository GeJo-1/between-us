import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMood } from "@/lib/moods";
import { getStatus } from "@/lib/statuses";
import {
  getGreeting,
  hoursAgoIso,
  nowIso,
  timeAgo,
  todayLabel,
  untilLabel,
} from "@/lib/time";
import { AffectionCard } from "@/components/affection-card";
import { AffectionFeed } from "@/components/affection-feed";
import { CheckInCard } from "@/components/check-in-card";
import { LiveRefresh } from "@/components/live-refresh";
import { PartnerHero } from "@/components/partner-hero";
import { StatusCard } from "@/components/status-card";
import { signOut } from "./login/actions";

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

  const { data: statuses } = await supabase
    .from("current_statuses")
    .select("user_id, status, note, expires_at")
    .gt("expires_at", nowIso());

  const { data: affections } = await supabase
    .from("affection_events")
    .select("id, kind, created_at")
    .neq("sender_id", user.id)
    .gte("created_at", hoursAgoIso(24))
    .order("created_at", { ascending: false })
    .limit(5);

  const feedItems = (affections ?? []).map((item) => ({
    id: item.id,
    kind: item.kind,
    ago: timeAgo(item.created_at),
  }));

  const myStatus = statuses?.find((s) => s.user_id === user.id);
  const theirStatus = statuses?.find((s) => s.user_id !== user.id);
  const theirStatusInfo = theirStatus ? getStatus(theirStatus.status) : null;
  const theirMood = theirs ? getMood(theirs.mood) : null;
  const partnerName = partner?.display_name ?? "Your person";

  return (
    <div className="mx-auto w-full max-w-md md:pt-6">
      <LiveRefresh />

      <PartnerHero
        date={todayLabel()}
        greeting={`${getGreeting()}, ${me?.display_name ?? "love"}`}
        partnerName={partnerName}
        mood={theirs?.mood ?? null}
        moodLabel={theirMood?.label ?? null}
        moodAgo={theirs ? timeAgo(theirs.created_at) : null}
        energy={theirs?.energy ?? null}
        note={theirs?.note ?? null}
        status={
          theirStatus && theirStatusInfo
            ? {
                key: theirStatusInfo.key,
                label: theirStatusInfo.label,
                tone: theirStatusInfo.tone,
                note: theirStatus.note,
                until: untilLabel(theirStatus.expires_at),
              }
            : null
        }
      />

      <main className="relative z-10 -mt-8 flex flex-col gap-5 px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <AffectionFeed partnerName={partnerName} items={feedItems} />

        <CheckInCard partnerName={partnerName} />

        <AffectionCard partnerName={partnerName} />

        <StatusCard
          current={
            myStatus
              ? {
                  status: myStatus.status,
                  note: myStatus.note,
                  expiresAt: myStatus.expires_at,
                }
              : null
          }
        />

        <form action={signOut}>
          <button
            type="submit"
            className="mx-auto flex items-center gap-2 py-3 text-sm text-muted"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </form>
      </main>
    </div>
  );
}