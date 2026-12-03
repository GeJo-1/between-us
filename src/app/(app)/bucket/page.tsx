import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatWhen } from "@/lib/album";
import type { BucketStatus } from "@/lib/bucket";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { BucketView, type BucketItem } from "@/components/bucket/bucket-view";

type Row = {
  id: string;
  created_by: string;
  title: string;
  note: string | null;
  category: string;
  status: BucketStatus;
  completed_at: string | null;
  completed_by: string | null;
};

export default async function BucketPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: profiles }] = await Promise.all([
    supabase
      .from("bucket_items")
      .select("id, created_by, title, note, category, status, completed_at, completed_by")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  const items: BucketItem[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    title: row.title,
    note: row.note,
    category: row.category,
    status: row.status,
    mine: row.created_by === user.id,
    doneWhen: row.completed_at ? formatWhen(row.completed_at).split(" · ")[0] : null,
    doneBy: row.completed_by
      ? row.completed_by === user.id
        ? "you"
        : (names.get(row.completed_by) ?? null)
      : null,
  }));

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["bucket_items"]} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            Still to come
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Bucket List
          </h1>
        </header>

        <BucketView items={items} />
      </div>
    </div>
  );
}