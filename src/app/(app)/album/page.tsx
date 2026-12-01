import Link from "next/link";
import { redirect } from "next/navigation";
import { Images, Play, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import {
  ALBUM_CATEGORIES,
  formatWhen,
  monthKey,
  monthLabel,
  splitColumns,
} from "@/lib/album";
import { AlbumCard } from "@/components/album/album-card";
import { AlbumStack } from "@/components/album/album-stack";
import { LookBack } from "@/components/album/look-back";
import { LiveRefresh } from "@/components/live-refresh";

type Media = {
  path: string;
  thumb_path: string | null;
  width: number | null;
  height: number | null;
  position: number;
};

type Row = {
  id: string;
  caption: string | null;
  tint: string | null;
  created_at: string;
  album_media: Media[];
};

type LookRow = {
  id: string;
  caption: string | null;
  created_at: string;
  album_media: { path: string; thumb_path: string | null; position: number }[];
};

type Client = Awaited<ReturnType<typeof createClient>>;

const TABLES = ["album_posts", "album_media", "album_month_picks"];
const TILTS = [-1.4, 1.1, -0.7, 1.5, -1.1, 0.8];
const DAY = 24 * 60 * 60 * 1000;

async function findLookBack(supabase: Client, now: number) {
  const windows = [
    { label: "Around this time last year", days: 365 },
    { label: "Around a month ago", days: 30 },
  ];

  for (const window of windows) {
    const centre = now - window.days * DAY;
    const { data } = await supabase
      .from("album_posts")
      .select("id, caption, created_at, album_media(path, thumb_path, position)")
      .gte("created_at", new Date(centre - 3 * DAY).toISOString())
      .lte("created_at", new Date(centre + 3 * DAY).toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    const post = ((data ?? []) as LookRow[])[0];
    const cover = post
      ? [...post.album_media].sort((a, b) => a.position - b.position)[0]
      : undefined;

    if (post && cover) {
      return {
        id: post.id,
        path: cover.thumb_path ?? cover.path,
        caption: post.caption,
        when: formatWhen(post.created_at),
        label: window.label,
      };
    }
  }

  return null;
}

export default async function AlbumPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const active = ALBUM_CATEGORIES.find((c) => c.key === category)?.key ?? null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let query = supabase
    .from("album_posts")
    .select(
      "id, caption, tint, created_at, album_media(path, thumb_path, width, height, position)"
    )
    .order("created_at", { ascending: false })
    .limit(120);

  if (active) query = query.eq("category", active);

  const [{ data }, { data: pickRows }, lookBack] = await Promise.all([
    query,
    supabase.from("album_month_picks").select("month, post_id"),
    active ? Promise.resolve(null) : findLookBack(supabase, new Date(nowIso()).getTime()),
  ]);

  const picks = new Map((pickRows ?? []).map((p) => [p.month, p.post_id]));

  const rows = (data ?? []) as Row[];
  const items = rows.flatMap((post, n) => {
    const media = [...post.album_media].sort((a, b) => a.position - b.position);
    const cover = media[0];
    if (!cover) return [];

    const raw = cover.width && cover.height ? cover.width / cover.height : 1;
    const ratio = Math.min(1.4, Math.max(0.7, raw));

    return [
      {
        id: post.id,
        path: cover.thumb_path ?? cover.path,
        fullPath: cover.path,
        count: media.length,
        ratio,
        caption: post.caption,
        tint: post.tint,
        tilt: TILTS[n % TILTS.length],
        tape: n % 3 === 0,
        index: n,
        height: 1 / ratio + (post.caption ? 0.3 : 0.05),
        month: monthKey(post.created_at),
        monthName: monthLabel(post.created_at),
      },
    ];
  });

  const photoTotal = rows.reduce((sum, post) => sum + post.album_media.length, 0);

  const sections: { key: string; name: string; list: typeof items }[] = [];
  for (const item of items) {
    const last = sections[sections.length - 1];
    if (last && last.key === item.month) last.list.push(item);
    else sections.push({ key: item.month, name: item.monthName, list: [item] });
  }

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  return (
    <div className="relative">
      <div aria-hidden="true" className="chat-backdrop page-backdrop text-canvas">
        <span className="chat-orb chat-orb-a" />
        <span className="chat-orb chat-orb-b" />
        <span className="chat-orb chat-orb-c" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <LiveRefresh tables={TABLES} />

        <header className="chat-header flex items-center justify-between gap-2 px-5 py-5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
              Our scrapbook
            </p>
            <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
              Album
            </h1>
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-canvas/70">
              <Images size={13} />
              {items.length} {items.length === 1 ? "moment" : "moments"}
              {photoTotal > items.length && ` · ${photoTotal} photos`}
            </p>
          </div>
          <AlbumStack paths={items.slice(0, 3).map((item) => item.path)} />
        </header>

        {lookBack && <LookBack {...lookBack} />}

        <nav
          aria-label="Categories"
          className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1"
        >
          <Link href="/album" className={chip(active === null)}>
            All
          </Link>
          {ALBUM_CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={`/album?category=${c.key}`}
              className={chip(active === c.key)}
            >
              {c.label}
            </Link>
          ))}
        </nav>

        {items.length === 0 ? (
          <div className="mt-20 flex flex-col items-center text-center">
            <span className="chat-heart flex h-16 w-16 items-center justify-center rounded-full">
              <Images size={28} />
            </span>
            <p className="mt-5 font-display text-3xl text-canvas">
              {active ? "Nothing in this one yet." : "Nothing here yet."}
            </p>
            <p className="mx-auto mt-2 max-w-xs text-sm text-canvas/65">
              Add something that caught your eye today.
            </p>
          </div>
        ) : (
          sections.map((section) => {
            const pickId = picks.get(section.key);
            const featured = section.list.find((item) => item.id === pickId);
            const rest = featured
              ? section.list.filter((item) => item !== featured)
              : section.list;
            const [left, right] = splitColumns(rest);

            return (
              <section key={section.key} className="mt-8">
                <div className="mb-5 flex items-center gap-3">
                  <h2 className="font-display text-xl text-canvas">
                    {section.name}
                  </h2>
                  <span className="h-px flex-1 bg-canvas/20" />
                  <Link
                    href={`/album/story/${section.key}`}
                    aria-label={`Play ${section.name} as a story`}
                    className="flex items-center gap-1.5 rounded-full bg-canvas/10 px-3 py-1.5 text-xs text-canvas ring-1 ring-canvas/20 transition active:scale-95"
                  >
                    <Play size={12} fill="currentColor" />
                    Play
                  </Link>
                </div>

                {featured && (
                  <div className="mb-6">
                    <AlbumCard
                      {...featured}
                      path={featured.fullPath}
                      tilt={-0.6}
                      featured
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 items-start gap-x-4">
                  {[left, right].map((column, c) => (
                    <div
                      key={c}
                      className={`flex flex-col gap-5 ${c === 1 ? "pt-6" : ""}`}
                    >
                      {column.map((item) => (
                        <AlbumCard key={item.id} {...item} />
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex w-full max-w-md justify-end px-5">
        <Link
          href="/album/new"
          aria-label="Add to the album"
          className="key-plum pointer-events-auto flex h-14 w-14 items-center justify-center transition active:scale-90"
        >
          <Plus size={24} />
        </Link>
      </div>
    </div>
  );
}