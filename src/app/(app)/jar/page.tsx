import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { JarView, type JarNote } from "@/components/jar/jar-view";

type Row = {
  id: string;
  author_id: string;
  audience: "partner" | "both";
  body: string;
  color: number;
  created_at: string;
};

export default async function JarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: profiles }] = await Promise.all([
    supabase
      .from("appreciation_notes")
      .select("id, author_id, audience, body, color, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const partnerName =
    profiles?.find((p) => p.id !== user.id)?.display_name ?? "Your person";

  const notes: JarNote[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    body: row.body,
    color: row.color,
    audience: row.audience,
    mine: row.author_id === user.id,
    when: formatWhen(row.created_at),
  }));

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["appreciation_notes"]} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            Kept for later
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Appreciation Jar
          </h1>
        </header>

        <JarView partnerName={partnerName} notes={notes} />
      </div>
    </div>
  );
}