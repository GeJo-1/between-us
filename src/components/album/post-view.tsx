"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  SendHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { removeMedia, useMediaUrl } from "@/lib/chat-media";
import { REACTIONS } from "@/lib/chat";
import { ReactionIcon } from "@/components/chat/reaction-icon";

type Photo = {
  path: string;
  thumb_path: string | null;
  width: number | null;
  height: number | null;
};

type ReactionRow = { user_id: string; kind: string };

type CommentItem = {
  id: string;
  body: string;
  mine: boolean;
  name: string;
  when: string;
};

type Props = {
  meId: string;
  postId: string;
  isMine: boolean;
  authorName: string;
  when: string;
  caption: string | null;
  category: string | null;
  location: string | null;
  photos: Photo[];
  reactions: ReactionRow[];
  comments: CommentItem[];
  month: string;
  isPick: boolean;
};

function Slide({
  path,
  ratio,
  onOpen,
}: {
  path: string;
  ratio: number;
  onOpen: () => void;
}) {
  const { url, failed } = useMediaUrl(path);

  return (
    <button
      type="button"
      aria-label="Open photo"
      onClick={onOpen}
      className="relative block w-full shrink-0 snap-center overflow-hidden rounded-3xl bg-canvas/10 ring-1 ring-canvas/15"
      style={{ aspectRatio: String(ratio) }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
        />
      ) : failed ? (
        <span className="absolute inset-0 flex items-center justify-center text-sm text-canvas/70">
          Photo unavailable
        </span>
      ) : (
        <span className="absolute inset-0 animate-pulse bg-black/10" />
      )}
    </button>
  );
}

function Viewer({ path, onClose }: { path: string; onClose: () => void }) {
  const { url } = useMediaUrl(path);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-label="Photo"
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/90 p-4"
    >
      <button
        type="button"
        aria-label="Close photo"
        onClick={onClose}
        className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
      >
        <X size={20} />
      </button>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Photo"
          className="max-h-full max-w-full rounded-lg object-contain"
        />
      )}
    </div>,
    document.body
  );
}

export function PostView({
  meId,
  postId,
  isMine,
  authorName,
  when,
  caption,
  category,
  location,
  photos,
  month,
  isPick,
  reactions: initialReactions,
  comments,
}: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reactions, setOptimistic] = useOptimistic(
    initialReactions,
    (current, kind: string) => {
      const others = current.filter((r) => r.user_id !== meId);
      const mine = current.find((r) => r.user_id === meId);
      return mine?.kind === kind ? others : [...others, { user_id: meId, kind }];
    }
  );

  const first = photos[0];
  const ratio =
    first?.width && first?.height
      ? Math.min(1.5, Math.max(0.75, first.width / first.height))
      : 1;

  const myKind = reactions.find((r) => r.user_id === meId)?.kind;

  function react(kind: string) {
    setError(null);
    startTransition(async () => {
      setOptimistic(kind);
      const supabase = createClient();

      const { error: failed } =
        myKind === kind
          ? await supabase
              .from("album_reactions")
              .delete()
              .eq("post_id", postId)
              .eq("user_id", meId)
          : await supabase
              .from("album_reactions")
              .upsert({ post_id: postId, kind }, { onConflict: "post_id,user_id" });

      if (failed) setError("Couldn't save that reaction.");
      router.refresh();
    });
  }

    async function togglePick() {
    setError(null);
    const supabase = createClient();

    const { error: failed } = isPick
      ? await supabase
          .from("album_month_picks")
          .delete()
          .eq("month", month)
          .eq("post_id", postId)
      : await supabase
          .from("album_month_picks")
          .upsert(
            { month, post_id: postId, picked_by: meId },
            { onConflict: "space_id,month" }
          );

    if (failed) {
      setError("Couldn't update the photo of the month.");
      return;
    }
    router.refresh();
  }

  async function addComment() {
    const body = comment.trim();
    if (!body || sending) return;

    setSending(true);
    setError(null);

    const { error: failed } = await createClient()
      .from("album_comments")
      .insert({ post_id: postId, body });

    setSending(false);

    if (failed) {
      setError("Couldn't send that comment. Try again.");
      return;
    }

    setComment("");
    router.refresh();
  }

  async function removeComment(id: string) {
    setError(null);
    const { error: failed } = await createClient()
      .from("album_comments")
      .delete()
      .eq("id", id);

    if (failed) {
      setError("Couldn't delete that comment.");
      return;
    }
    router.refresh();
  }

  async function removePost() {
    setError(null);
    const paths = photos.flatMap((p) =>
      [p.path, p.thumb_path].filter((x): x is string => Boolean(x))
    );

    const { error: failed } = await createClient()
      .from("album_posts")
      .delete()
      .eq("id", postId);

    if (failed) {
      setConfirming(false);
      setError("Couldn't delete that post. Try again.");
      return;
    }

    await Promise.all(paths.map((path) => removeMedia(path)));
    router.push("/album");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 pb-32 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href="/album"
        className="inline-flex items-center gap-1.5 text-sm text-canvas/70"
      >
        <ArrowLeft size={16} />
        Album
      </Link>

      <div className="relative mt-3">
        <div
          onScroll={(event) => {
            const el = event.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto"
        >
          {photos.map((photo) => (
            <Slide
              key={photo.path}
              path={photo.path}
              ratio={ratio}
              onOpen={() => setViewing(photo.path)}
            />
          ))}
        </div>

          <button
          type="button"
          aria-pressed={isPick}
          aria-label={
            isPick ? "Remove as photo of the month" : "Make photo of the month"
          }
          onClick={() => void togglePick()}
          className={`absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-white backdrop-blur ${
            isPick ? "bg-rose" : "bg-black/50"
          }`}
        >
          <Star size={13} fill={isPick ? "currentColor" : "none"} />
          {isPick ? "Photo of the month" : "Pin"}
        </button>

        {photos.length > 1 && (
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">
            {Math.min(index, photos.length - 1) + 1} / {photos.length}
          </span>
        )}
      </div>

      <section className="paper mt-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-plum">{authorName}</p>
            <p className="text-xs text-muted">{when}</p>
          </div>
          {category && (
            <span className="well shrink-0 rounded-full px-3 py-1 text-xs text-plum">
              {category}
            </span>
          )}
        </div>

        {location && (
          <p className="mt-2 flex items-center gap-1 text-xs text-muted">
            <MapPin size={13} />
            {location}
          </p>
        )}

        {caption && (
          <p className="mt-3 whitespace-pre-wrap wrap-break-word font-hand text-2xl leading-snug text-ink">
            {caption}
          </p>
        )}

        <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-4">
          {REACTIONS.map((reaction) => {
            const count = reactions.filter((r) => r.kind === reaction.key).length;
            const selected = myKind === reaction.key;
            return (
              <button
                key={reaction.key}
                type="button"
                aria-label={reaction.label}
                aria-pressed={selected}
                onClick={() => react(reaction.key)}
                className={`flex h-10 items-center justify-center gap-1 rounded-full px-3 transition-transform active:scale-90 ${
                  selected ? "bg-blush ring-2 ring-rose" : "well"
                }`}
              >
                <ReactionIcon kind={reaction.key} size={18} />
                {count > 0 && (
                  <span className="text-xs text-muted">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="paper mt-4 p-5">
        <h2 className="font-display text-xl text-plum">Comments</h2>

        {comments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Nothing yet. Say what you think.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3.5">
            {comments.map((item) => (
              <li key={item.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">
                    <span className="font-medium text-plum">{item.name}</span>
                    {" · "}
                    {item.when}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm text-ink">
                    {item.body}
                  </p>
                </div>
                {item.mine && (
                  <button
                    type="button"
                    aria-label="Delete comment"
                    onClick={() => void removeComment(item.id)}
                    className="mt-0.5 text-muted active:scale-90"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex items-end gap-2">
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={500}
            rows={1}
            placeholder="Add a comment"
            className="min-h-11 min-w-0 flex-1 resize-none rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose"
          />
          <button
            type="button"
            aria-label="Send comment"
            disabled={sending || !comment.trim()}
            onClick={() => void addComment()}
            className="key-plum flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-50"
          >
            <SendHorizontal size={18} />
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>

      {isMine && (
        <div className="mt-5 flex justify-center">
          {confirming ? (
            <div className="flex items-center gap-2 text-sm text-canvas">
              <span>Delete this post for both of you?</span>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-full px-3 py-1.5 text-canvas/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void removePost()}
                className="chip-on rounded-full px-3 py-1.5 font-medium"
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1.5 text-sm text-canvas/70"
            >
              <Trash2 size={14} />
              Delete post
            </button>
          )}
        </div>
      )}

      {viewing && <Viewer path={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}