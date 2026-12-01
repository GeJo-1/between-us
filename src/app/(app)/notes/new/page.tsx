import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import { snippet } from "@/lib/chat";
import { todayAndTomorrow } from "@/lib/our-notes";
import { NoteEditor } from "@/components/notes/note-editor";
import { NotesBackdrop } from "@/components/notes/backdrop";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function NewNotePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; reply?: string; private?: string }>;
}) {
  const { edit, reply, private: priv } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");
  const partnerName =
    profiles?.find((p) => p.id !== user.id)?.display_name ?? "Your person";

  const now = new Date(nowIso()).getTime();

  let initial = null;
  if (edit && UUID.test(edit)) {
    const { data } = await supabase
      .from("notes")
      .select(
        "id, sender_id, audience, title, body, stationery, category, photo_path, available_at"
      )
      .eq("id", edit)
      .maybeSingle();

    const future = data?.available_at ? Date.parse(data.available_at) > now : false;
    const editable =
      data &&
      data.sender_id === user.id &&
      (data.audience === "private" || !data.available_at || future);

    if (data && editable) {
      initial = {
        id: data.id,
        audience: data.audience as "partner" | "private",
        title: data.title,
        body: data.body,
        stationery: data.stationery,
        category: data.category,
        photoPath: data.photo_path,
        availableAt: data.available_at,
        isScheduled: data.audience === "partner" && future,
      };
    }
  }

  let replyTo: { id: string; label: string } | null = null;
  if (reply && UUID.test(reply) && !initial) {
    const { data } = await supabase
      .from("notes")
      .select("id, title, body")
      .eq("id", reply)
      .maybeSingle();
    if (data) {
      replyTo = { id: data.id, label: data.title || snippet(data.body, 40) };
    }
  }

  const { today, tomorrow } = todayAndTomorrow();

  return (
    <div className="relative">
      <NotesBackdrop />
      <div className="relative z-10">
        <NoteEditor
          partnerName={partnerName}
          today={today}
          tomorrow={tomorrow}
          initial={initial ?? undefined}
          replyTo={replyTo}
          startPrivate={priv === "1"}
        />
      </div>
    </div>
  );
}