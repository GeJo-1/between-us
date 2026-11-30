import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChatView } from "@/components/chat/chat-view";
import {
  MESSAGE_COLUMNS,
  PAGE_SIZE,
  type Message,
  type Reaction,
} from "@/lib/chat";

export default async function ChatPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");

  const partner = profiles?.find((p) => p.id !== user.id);

  const { data: rows } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  const newestFirst = (rows ?? []) as Message[];
  const messages = [...newestFirst].reverse();
  const ids = messages.map((m) => m.id);

  const { data: reactions } = ids.length
    ? await supabase
        .from("message_reactions")
        .select("message_id, user_id, kind")
        .in("message_id", ids)
    : { data: [] };

  return (
    <ChatView
      meId={user.id}
      partnerName={partner?.display_name ?? "Your person"}
      initialMessages={messages}
      initialReactions={(reactions ?? []) as Reaction[]}
      hasMore={newestFirst.length === PAGE_SIZE}
    />
  );
}