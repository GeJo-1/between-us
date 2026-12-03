import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { todayAndTomorrow } from "@/lib/our-notes";
import { LetterEditor } from "@/components/letters/letter-editor";
import { NotesBackdrop } from "@/components/notes/backdrop";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function NewLetterPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;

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

  let initial = null;
  if (edit && UUID.test(edit)) {
    const { data: letter } = await supabase
      .from("letters")
      .select("id, author_id, title, stationery, unlock_at, sealed_at, opened_at")
      .eq("id", edit)
      .maybeSingle();

    if (letter && letter.author_id === user.id && !letter.opened_at) {
      const { data: content } = await supabase
        .from("letter_contents")
        .select("body")
        .eq("letter_id", letter.id)
        .maybeSingle();

      initial = {
        id: letter.id,
        title: letter.title,
        body: content?.body ?? "",
        stationery: letter.stationery,
        unlockAt: letter.unlock_at,
        sealed: Boolean(letter.sealed_at),
      };
    }
  }

  const { today, tomorrow } = todayAndTomorrow();

  return (
    <div className="relative">
      <NotesBackdrop />
      <div className="relative z-10">
        <LetterEditor
          partnerName={partnerName}
          today={today}
          tomorrow={tomorrow}
          initial={initial ?? undefined}
        />
      </div>
    </div>
  );
}