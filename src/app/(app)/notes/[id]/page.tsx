import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import { formatWhen } from "@/lib/album";
import { snippet } from "@/lib/chat";
import { noteCategoryLabel } from "@/lib/our-notes";
import { LiveRefresh } from "@/components/live-refresh";
import { NoteView } from "@/components/notes/note-view";
import { NotesBackdrop } from "@/components/notes/backdrop";

const TABLES = ["notes", "note_reactions"];

export default async function NotePage({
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

  const { data: note } = await supabase
    .from("notes")
    .select(
      "id, sender_id, audience, title, body, stationery, category, photo_path, available_at, read_at, reply_to, created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (!note) notFound();

  const [{ data: reactions }, { data: profiles }, replyRow] = await Promise.all([
    supabase.from("note_reactions").select("user_id, kind").eq("note_id", id),
    supabase.from("profiles").select("id, display_name"),
    note.reply_to
      ? supabase
          .from("notes")
          .select("id, title, body")
          .eq("id", note.reply_to)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const now = new Date(nowIso()).getTime();
  const mine = note.sender_id === user.id;
  const isPrivate = note.audience === "private";
  const availableMs = note.available_at ? Date.parse(note.available_at) : null;
  const pending = availableMs !== null && availableMs > now;
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  let status: string;
  if (isPrivate) status = "Only you can see this";
  else if (!note.available_at) status = "Draft";
  else if (pending) status = `Scheduled for ${formatWhen(note.available_at)}`;
  else if (mine) {
    status = note.read_at
      ? `Opened ${formatWhen(note.read_at)}`
      : "Delivered, not opened yet";
  } else {
    status = formatWhen(note.available_at);
  }

  const canEdit = mine && (isPrivate || !note.available_at || pending);
  const reply = replyRow.data;

  return (
    <div className="relative">
      <NotesBackdrop />
      <div className="relative z-10">
        <LiveRefresh tables={TABLES} />
        <NoteView
          meId={user.id}
          id={note.id}
          mine={mine}
          isPrivate={isPrivate}
          unread={!mine && !isPrivate && !note.read_at}
          senderName={mine ? "You" : (names.get(note.sender_id) ?? "Someone")}
          status={status}
          title={note.title}
          body={note.body}
          stationery={note.stationery}
          category={noteCategoryLabel(note.category)}
          photoPath={note.photo_path}
          canEdit={canEdit}
          canReact={!mine && !isPrivate}
          replyTo={
            reply
              ? { id: reply.id, label: reply.title || snippet(reply.body, 40) }
              : null
          }
          reactions={(reactions ?? []) as { user_id: string; kind: string }[]}
        />
      </div>
    </div>
  );
}