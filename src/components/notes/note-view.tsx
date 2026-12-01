"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CornerUpLeft, Pencil, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { removeMedia, useMediaUrl } from "@/lib/chat-media";
import { REACTIONS } from "@/lib/chat";
import { ReactionIcon } from "@/components/chat/reaction-icon";

type Props = {
  meId: string;
  id: string;
  mine: boolean;
  isPrivate: boolean;
  unread: boolean;
  senderName: string;
  status: string;
  title: string | null;
  body: string;
  stationery: string;
  category: string | null;
  photoPath: string | null;
  canEdit: boolean;
  canReact: boolean;
  replyTo: { id: string; label: string } | null;
  reactions: { user_id: string; kind: string }[];
};

function NotePhoto({ path }: { path: string }) {
  const { url, failed } = useMediaUrl(path);
  return (
    <div className="relative mt-4 overflow-hidden rounded-xl bg-black/10">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="w-full object-cover" />
      ) : failed ? (
        <p className="p-6 text-center text-sm opacity-70">Photo unavailable</p>
      ) : (
        <div className="aspect-4/3 animate-pulse bg-black/10" />
      )}
    </div>
  );
}

export function NoteView({
  meId,
  id,
  mine,
  isPrivate,
  unread,
  senderName,
  status,
  title,
  body,
  stationery,
  category,
  photoPath,
  canEdit,
  canReact,
  replyTo,
  reactions,
}: Props) {
  const router = useRouter();
  const marked = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!unread || marked.current) return;
    marked.current = true;
    void createClient()
      .rpc("mark_our_note_read", { note_id: id })
      .then(() => router.refresh());
  }, [unread, id, router]);

  const myKind = reactions.find((r) => r.user_id === meId)?.kind;

  async function react(kind: string) {
    setError(null);
    const supabase = createClient();
    const { error: failed } =
      myKind === kind
        ? await supabase
            .from("note_reactions")
            .delete()
            .eq("note_id", id)
            .eq("user_id", meId)
        : await supabase
            .from("note_reactions")
            .upsert({ note_id: id, kind }, { onConflict: "note_id,user_id" });

    if (failed) setError("Couldn't save that reaction.");
    router.refresh();
  }

  async function remove() {
    setError(null);
    const { error: failed } = await createClient()
      .from("notes")
      .delete()
      .eq("id", id);

    if (failed) {
      setConfirming(false);
      setError("Couldn't delete that. Try again.");
      return;
    }

    if (photoPath) await removeMedia(photoPath);
    router.push("/notes");
    router.refresh();
  }

  const shown = REACTIONS.filter(
    (reaction) =>
      canReact || reactions.some((r) => r.kind === reaction.key)
  );

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-40 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <Link
        href="/notes"
        className="inline-flex items-center gap-1.5 text-sm text-canvas/75"
      >
        <ArrowLeft size={16} />
        Notes
      </Link>

      {replyTo && (
        <Link
          href={`/notes/${replyTo.id}`}
          className="mt-3 flex items-center gap-1.5 text-sm text-canvas/70"
        >
          <CornerUpLeft size={14} />
          In reply to “{replyTo.label}”
        </Link>
      )}

      <article className="stationery mt-4 p-6" data-stationery={stationery}>
        <div className="flex items-start justify-between gap-3 text-xs opacity-70">
          <span>
            {isPrivate ? "My notebook" : `From ${senderName}`}
          </span>
          {category && <span>{category}</span>}
        </div>

        {title && (
          <h1 className="mt-3 font-display text-3xl leading-tight">{title}</h1>
        )}

        <p className="s-lines mt-4 whitespace-pre-wrap wrap-break-word font-hand text-2xl leading-8">
          {body}
        </p>

        {photoPath && <NotePhoto path={photoPath} />}

        <p className="mt-5 text-xs opacity-65">{status}</p>
      </article>

      {shown.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {shown.map((reaction) => {
            const count = reactions.filter((r) => r.kind === reaction.key).length;
            const selected = myKind === reaction.key;
            return (
              <button
                key={reaction.key}
                type="button"
                disabled={!canReact}
                aria-label={reaction.label}
                aria-pressed={selected}
                onClick={() => void react(reaction.key)}
                className={`flex h-10 items-center justify-center gap-1 rounded-full px-3 transition-transform active:scale-90 ${
                  selected ? "bg-blush ring-2 ring-rose" : "well"
                }`}
              >
                <ReactionIcon kind={reaction.key} size={18} />
                {count > 0 && <span className="text-xs text-muted">{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {canReact && (
          <Link
            href={`/notes/new?reply=${id}`}
            className="chip-on flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium"
          >
            <CornerUpLeft size={15} />
            Reply with a note
          </Link>
        )}

        {canEdit && (
          <Link
            href={`/notes/new?edit=${id}`}
            className="flex items-center gap-1.5 rounded-full bg-canvas/10 px-4 py-2.5 text-sm text-canvas ring-1 ring-canvas/20"
          >
            <Pencil size={14} />
            Edit
          </Link>
        )}

        {mine &&
          (confirming ? (
            <span className="flex items-center gap-2 text-sm text-canvas">
              {isPrivate ? "Delete this note?" : "Delete for both of you?"}
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-full px-3 py-1.5 text-canvas/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void remove()}
                className="chip-on rounded-full px-3 py-1.5 font-medium"
              >
                Delete
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1.5 px-2 py-2 text-sm text-canvas/70"
            >
              <Trash2 size={14} />
              Delete
            </button>
          ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose">
          {error}
        </p>
      )}
    </div>
  );
}