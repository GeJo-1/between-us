import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { shortDay } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { SavedView, type SavedItem } from "@/components/saved/saved-view";

type Row = {
  id: string;
  author_id: string;
  kind: "link" | "file" | "text";
  title: string;
  url: string | null;
  body: string | null;
  category: string;
  pinned: boolean;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  file_type: string | null;
  created_at: string;
};

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: profiles }] = await Promise.all([
    supabase
      .from("saved_items")
      .select(
        "id, author_id, kind, title, url, body, category, pinned, file_path, file_name, file_size, file_type, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  const items: SavedItem[] = ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    url: row.url,
    body: row.body,
    category: row.category,
    pinned: row.pinned,
    mine: row.author_id === user.id,
    who: row.author_id === user.id ? "You" : (names.get(row.author_id) ?? "Someone"),
    when: shortDay(row.created_at),
    filePath: row.file_path,
    fileName: row.file_name,
    fileSize: row.file_size,
    fileType: row.file_type,
  }));

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["saved_items"]} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            Easy to find again
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Links &amp; Files
          </h1>
        </header>

        <SavedView items={items} />
      </div>
    </div>
  );
}