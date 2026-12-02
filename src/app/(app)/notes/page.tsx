import Link from "next/link";
import { redirect } from "next/navigation";
import { NotebookPen, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NoteCard } from "@/components/notes/note-card";
import { NotesBackdrop } from "@/components/notes/backdrop";

type Row = {
  id: string;
  sender_id: string;
  audience: "partner" | "private";
  title: string | null;
  body: string;
  stationery: string;
  category: string | null;
  photo_path: string | null;
  available_at: string | null;
  read_at: string | null;
  created_at: string;
};

const TABLES = ["notes", "note_reactions"];

const TABS = [
  { key: "received", label: "Received" },
  { key: "sent", label: "Sent" },
  { key: "drafts", label: "Drafts" },
  { key: "notebook", label: "Notebook" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function emptyCopy(partnerName: string): Record<TabKey, { title: string; text: string }> {
  return {
    received: {
      title: "Nothing waiting.",
      text: `When ${partnerName} leaves you a note, it will be here.`,
    },
    sent: {
      title: "Nothing sent yet.",
      text: `Leave a little note for ${partnerName}.`,
    },
    drafts: {
      title: "No drafts.",
      text: "Half-finished thoughts you save will wait here.",
    },
    notebook: {
      title: "Your notebook is empty.",
      text: "A private place to write things down. Only you can see it.",
    },
  };
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active: TabKey = TABS.find((t) => t.key === tab)?.key ?? "received";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: profiles }] = await Promise.all([
    supabase
      .from("notes")
      .select(
        "id, sender_id, audience, title, body, stationery, category, photo_path, available_at, read_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const rows = (data ?? []) as Row[];
  const now = new Date(nowIso()).getTime();
  const partner = profiles?.find((p) => p.id !== user.id);
  const partnerName = partner?.display_name ?? "Your person";

  const byAvailable = (a: Row, b: Row) =>
    Date.parse(b.available_at ?? b.created_at) -
    Date.parse(a.available_at ?? a.created_at);

  const lists: Record<TabKey, Row[]> = {
    received: rows.filter((r) => r.sender_id !== user.id).sort(byAvailable),
    sent: rows
      .filter(
        (r) => r.sender_id === user.id && r.audience === "partner" && r.available_at
      )
      .sort(byAvailable),
    drafts: rows.filter(
      (r) => r.sender_id === user.id && r.audience === "partner" && !r.available_at
    ),
    notebook: rows.filter((r) => r.sender_id === user.id && r.audience === "private"),
  };

  const empty = emptyCopy(partnerName);
  const unread = lists.received.filter((r) => !r.read_at).length;
  const list = lists[active];

  function metaFor(row: Row) {
    if (active === "received") {
      return formatWhen(row.available_at ?? row.created_at);
    }
    if (active === "drafts") return `Draft · ${formatWhen(row.created_at)}`;
    if (active === "notebook") return formatWhen(row.created_at);
    const at = Date.parse(row.available_at ?? row.created_at);
    if (at > now) return `Scheduled · ${formatWhen(row.available_at!)}`;
    return `${row.read_at ? "Opened" : "Delivered"} · ${formatWhen(row.available_at!)}`;
  }

  const chip = (selected: boolean) =>
    `relative shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={TABLES} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            Thoughts, kept
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Our Notes
          </h1>
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-canvas/70">
            <NotebookPen size={13} />
            {unread > 0
              ? `${unread} unread from ${partnerName}`
              : `A little space to leave a thought, a memory, or something you want ${partnerName} to see.`}
          </p>
        </header>

        <nav
          aria-label="Notes"
          className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1"
        >
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.key === "received" ? "/notes" : `/notes?tab=${t.key}`}
              className={chip(active === t.key)}
            >
              {t.label}
              {t.key === "received" && unread > 0 && (
                <span className="ml-1.5 rounded-full bg-rose px-1.5 py-0.5 text-[10px] text-cream">
                  {unread}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {list.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <span className="chat-heart flex h-16 w-16 items-center justify-center rounded-full">
              <NotebookPen size={26} />
            </span>
            <p className="mt-5 font-display text-3xl text-canvas">
            {empty[active].title}
            </p>
            <p className="mx-auto mt-2 max-w-xs text-sm text-canvas/65">
            {empty[active].text}
            </p>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-4">
            {list.map((row, i) => (
              <NoteCard
                key={row.id}
                id={row.id}
                title={row.title}
                body={row.body}
                stationery={row.stationery}
                category={row.category}
                meta={metaFor(row)}
                unread={active === "received" && !row.read_at}
                hasPhoto={Boolean(row.photo_path)}
                index={i}
              />
            ))}
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex w-full max-w-md justify-end px-5">
        <Link
          href={active === "notebook" ? "/notes/new?private=1" : "/notes/new"}
          aria-label="Write a note"
          className="key-plum pointer-events-auto flex h-14 w-14 items-center justify-center transition active:scale-90"
        >
          <Plus size={24} />
        </Link>
      </div>
    </div>
  );
}