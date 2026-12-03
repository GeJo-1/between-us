import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { nowIso } from "@/lib/time";
import { formatWhen } from "@/lib/album";
import { LiveRefresh } from "@/components/live-refresh";
import { NotesBackdrop } from "@/components/notes/backdrop";
import { LetterView } from "@/components/letters/letter-view";

export default async function LetterPage({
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

  const { data: letter } = await supabase
    .from("letters")
    .select("id, author_id, title, stationery, unlock_at, sealed_at, opened_at")
    .eq("id", id)
    .maybeSingle();

  if (!letter) notFound();

  const [{ data: content }, { data: profiles }] = await Promise.all([
    supabase.from("letter_contents").select("body").eq("letter_id", id).maybeSingle(),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const now = new Date(nowIso()).getTime();
  const mine = letter.author_id === user.id;
  const sealed = Boolean(letter.sealed_at);
  const opened = Boolean(letter.opened_at);
  const pending = letter.unlock_at !== null && Date.parse(letter.unlock_at) > now;
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  let status: string;
  if (mine) {
    if (!sealed) status = "Draft";
    else if (opened) status = `Opened ${formatWhen(letter.opened_at!)}`;
    else if (pending) status = `Sealed · opens ${formatWhen(letter.unlock_at!)}`;
    else status = "Sealed · not opened yet";
  } else if (opened) {
    status = `Opened ${formatWhen(letter.opened_at!)}`;
  } else if (pending) {
    status = `Opens ${formatWhen(letter.unlock_at!)}`;
  } else {
    status = "Ready to open";
  }

  return (
    <div className="relative">
      <NotesBackdrop />
      <div className="relative z-10">
        <LiveRefresh tables={["letters"]} />
        <LetterView
          id={letter.id}
          mine={mine}
          title={letter.title}
          stationery={letter.stationery}
          body={content?.body ?? null}
          status={status}
          canOpen={!mine && sealed && !opened && !pending}
          lockedText={
            pending && letter.unlock_at
              ? `Opens ${formatWhen(letter.unlock_at)}`
              : null
          }
          opened={opened}
          canEdit={mine && !opened}
          authorName={mine ? "You" : (names.get(letter.author_id) ?? "Someone")}
        />
      </div>
    </div>
  );
}