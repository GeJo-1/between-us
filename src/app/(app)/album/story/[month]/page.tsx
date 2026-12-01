import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { monthLabel, shortDay } from "@/lib/album";
import { StoryPlayer, type StorySlide } from "@/components/album/story-player";

type Row = {
  id: string;
  author_id: string;
  caption: string | null;
  location: string | null;
  created_at: string;
  album_media: { path: string; position: number }[];
};

export default async function StoryPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!match) notFound();

  const year = Number(match[1]);
  const m = Number(match[2]);
  const start = new Date(Date.UTC(year, m - 1, 1)).toISOString();
  const end = new Date(Date.UTC(year, m, 1)).toISOString();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data }, { data: pick }, { data: profiles }] = await Promise.all([
    supabase
      .from("album_posts")
      .select("id, author_id, caption, location, created_at, album_media(path, position)")
      .gte("created_at", start)
      .lt("created_at", end)
      .order("created_at", { ascending: true }),
    supabase
      .from("album_month_picks")
      .select("post_id")
      .eq("month", month)
      .maybeSingle(),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const posts = ((data ?? []) as Row[]).filter((p) => p.album_media.length > 0);
  if (posts.length === 0) notFound();

  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  const pickId = pick?.post_id;
  const ordered = pickId
    ? [...posts.filter((p) => p.id === pickId), ...posts.filter((p) => p.id !== pickId)]
    : posts;

  const slides: StorySlide[] = ordered.flatMap((post) => {
    const who =
      post.author_id === user.id ? "You" : (names.get(post.author_id) ?? "Someone");
    return [...post.album_media]
      .sort((a, b) => a.position - b.position)
      .map((media, i) => ({
        key: `${post.id}-${i}`,
        path: media.path,
        caption: i === 0 ? post.caption : null,
        location: i === 0 ? post.location : null,
        who,
        day: shortDay(post.created_at),
      }));
  });

  return (
    <StoryPlayer
      title={monthLabel(start)}
      slides={slides}
      moments={posts.length}
      photos={slides.length}
    />
  );
}