import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { LetterCard } from "@/components/letters/letter-card";

type Row = {
  id: string;
  author_id: string;
  title: string;
  stationery: string;
  unlock_at: string | null;
  sealed_at: string | null;
  opened_at: string | null;
};

const TABS = [
  { key: "received", label: "For you" },
  { key: "sent", label: "Written by you" },
  { key: "drafts", label: "Drafts" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function empty(tab: TabKey, partnerName: string) {
  if (tab === "received") {
    return {
      title: "No letters yet.",
      text: `When ${partnerName} writes you one, it will wait here.`,
    };
  }
  if (tab === "sent") {
    return {
      title: "Nothing sealed yet.",
      text: "Write something they can open when they need it most.",
    };
  }
  return { title: "No drafts.", text: "Letters you haven't sealed will wait here." };
}

export default async function LettersPage({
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
      .from("letters")
      .select("id, author_id, title, stationery, unlock_at, sealed_at, opened_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const rows = (data ?? []) as Row[];
  const now = new Date(nowIso()).getTime();
  const partnerName =
    profiles?.find((p) => p.id !== user.id)?.display_name ?? "Your person";

  const locked = (r: Row) => r.unlock_at !== null && Date.parse(r.unlock_at) > now;

  const lists: Record<TabKey, Row[]> = {
    received: rows.filter((r) => r.author_id !== user.id),
    sent: rows.filter((r) => r.author_id === user.id && r.sealed_at),
    drafts: rows.filter((r) => r.author_id === user.id && !r.sealed_at),
  };

  const ready = lists.received.filter((r) => !r.opened_at && !locked(r)).length;
  const list = lists[active];
  const copy = empty(active, partnerName);

  function cardFor(row: Row) {
    if (active === "drafts") {
      return { kind: "draft" as const, status: "Draft · tap to continue" };
    }

    if (active === "received") {
      if (row.opened_at) {
        return { kind: "opened" as const, status: `Opened ${formatWhen(row.opened_at)}` };
      }
      if (locked(row)) {
        return { kind: "locked" as const, status: `Opens ${formatWhen(row.unlock_at!)}` };
      }
      return { kind: "ready" as const, status: "Ready to open" };
    }

    if (row.opened_at) {
      return { kind: "opened" as const, status: `Opened ${formatWhen(row.opened_at)}` };
    }
    if (locked(row)) {
      return { kind: "locked" as const, status: `Opens ${formatWhen(row.unlock_at!)}` };
    }
    return { kind: "waiting" as const, status: "Not opened yet" };
  }

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={["letters"]} />

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            For the right moment
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Open When Letters
          </h1>
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-canvas/70">
            <Mail size={13} />
            {ready > 0
              ? `${ready} waiting for you to open`
              : "Longer letters, kept for when they're needed."}
          </p>
        </header>

        <nav
          aria-label="Letters"
          className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1"
        >
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.key === "received" ? "/letters" : `/letters?tab=${t.key}`}
              className={chip(active === t.key)}
            >
              {t.label}
              {t.key === "received" && ready > 0 && (
                <span className="ml-1.5 rounded-full bg-rose px-1.5 py-0.5 text-[10px] text-cream">
                  {ready}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {list.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <span className="chat-heart flex h-16 w-16 items-center justify-center rounded-full">
              <Mail size={26} />
            </span>
            <p className="mt-5 font-display text-3xl text-canvas">{copy.title}</p>
            <p className="mx-auto mt-2 max-w-xs text-sm text-canvas/65">{copy.text}</p>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-4">
            {list.map((row, i) => {
              const card = cardFor(row);
              return (
                <LetterCard
                  key={row.id}
                  id={row.id}
                  title={row.title}
                  stationery={row.stationery}
                  kind={card.kind}
                  status={card.status}
                  index={i}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex w-full max-w-md justify-end px-5">
        <Link
          href="/letters/new"
          aria-label="Write a letter"
          className="key-plum pointer-events-auto flex h-14 w-14 items-center justify-center transition active:scale-90"
        >
          <Plus size={24} />
        </Link>
      </div>
    </div>
  );
}