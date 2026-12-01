import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { categoryLabel, formatWhen, monthKey } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { PostView } from "@/components/album/post-view";

const TABLES = [
  "album_posts",
  "album_media",
  "album_reactions",
  "album_comments",
  "album_month_picks",
];

type Photo = {
  path: string;
  thumb_path: string | null;
  width: number | null;
  height: number | null;
  position: number;
};

export default async function AlbumPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: post } = await supabase
    .from("album_posts")
    .select(
      "id, author_id, caption, category, location, created_at, album_media(path, thumb_path, width, height, position)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!post) notFound();

  const [{ data: reactions }, { data: comments }, { data: profiles }] =
    await Promise.all([
      supabase.from("album_reactions").select("user_id, kind").eq("post_id", id),
      supabase
        .from("album_comments")
        .select("id, author_id, body, created_at")
        .eq("post_id", id)
        .order("created_at", { ascending: true }),
      supabase.from("profiles").select("id, display_name"),
    ]);

  const month = monthKey(post.created_at);
  const { data: pick } = await supabase
    .from("album_month_picks")
    .select("post_id")
    .eq("month", month)
    .maybeSingle();

  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  const photos = [...((post.album_media ?? []) as Photo[])].sort(
    (a, b) => a.position - b.position
  );

  return (
    <>
      <LiveRefresh tables={TABLES} />
      <PostView
        meId={user.id}
        postId={post.id}
        isMine={post.author_id === user.id}
        authorName={
          post.author_id === user.id ? "You" : (names.get(post.author_id) ?? "Someone")
        }
        when={formatWhen(post.created_at)}
        caption={post.caption}
        category={categoryLabel(post.category)}
        location={post.location}
        photos={photos}
        month={month}
        isPick={pick?.post_id === post.id}
        reactions={(reactions ?? []) as { user_id: string; kind: string }[]}
        comments={(comments ?? []).map((c) => ({
          id: c.id,
          body: c.body,
          mine: c.author_id === user.id,
          name:
            c.author_id === user.id ? "You" : (names.get(c.author_id) ?? "Someone"),
          when: formatWhen(c.created_at),
        }))}
      />
    </>
  );
}