"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MoodFace } from "@/components/mood-face";
import { ChatScrollbar } from "@/components/chat/chat-scrollbar";
import { Composer } from "@/components/chat/composer";
import { MessageRow } from "@/components/chat/message-row";
import { useNow } from "@/lib/use-now";
import { removeMedia } from "@/lib/chat-media";
import {
  EDIT_WINDOW_MS,
  MESSAGE_COLUMNS,
  PAGE_SIZE,
  dayLabel,
  mergeMany,
  mergeMessage,
  sameDay,
  type LocalMessage,
  type Message,
  type Reaction,
} from "@/lib/chat";

type Props = {
  meId: string;
  partnerName: string;
  initialMessages: Message[];
  initialReactions: Reaction[];
  hasMore: boolean;
};

export function ChatView({
  meId,
  partnerName,
  initialMessages,
  initialReactions,
  hasMore: initialHasMore,
}: Props) {
  const now = useNow();
  const listRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const restoreFrom = useRef<number | null>(null);

  const [messages, setMessages] = useState<LocalMessage[]>(initialMessages);
  const [reactions, setReactions] = useState<Reaction[]>(initialReactions);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<LocalMessage | null>(null);
  const [editing, setEditing] = useState<LocalMessage | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const [scrollSignal, setScrollSignal] = useState(0);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [flashId, setFlashId] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [showJump, setShowJump] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const byId = useMemo(
    () => new Map(messages.map((m) => [m.id, m] as const)),
    [messages]
  );

  const reactionsByMessage = useMemo(() => {
    const map = new Map<string, Reaction[]>();
    for (const reaction of reactions) {
      const list = map.get(reaction.message_id) ?? [];
      list.push(reaction);
      map.set(reaction.message_id, list);
    }
    return map;
  }, [reactions]);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
  }, []);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el || restoreFrom.current === null) return;
    el.scrollTo({ top: el.scrollHeight - restoreFrom.current, behavior: "auto" });
    restoreFrom.current = null;
  }, [messages]);

  useEffect(() => {
    if (scrollSignal === 0) return;
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [scrollSignal]);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    function receive(row: Message, isNew: boolean) {
      setMessages((prev) => mergeMessage(prev, row));
      if (!isNew || row.sender_id === meId) return;
      setFresh((prev) => new Set(prev).add(row.id));
      if (atBottom.current) {
        setScrollSignal((n) => n + 1);
      } else {
        setUnseen((n) => n + 1);
      }
    }

    async function refreshLatest() {
      const { data } = await supabase
        .from("messages")
        .select(MESSAGE_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(PAGE_SIZE);

      const latest = (data ?? []) as Message[];
      if (latest.length === 0) return;

      const ids = latest.map((m) => m.id);
      const { data: rx } = await supabase
        .from("message_reactions")
        .select("message_id, user_id, kind")
        .in("message_id", ids);

      const idSet = new Set(ids);
      setMessages((prev) => mergeMany(prev, latest));
      setReactions((prev) => [
        ...prev.filter((r) => !idSet.has(r.message_id)),
        ...((rx ?? []) as Reaction[]),
      ]);
      if (atBottom.current) setScrollSignal((n) => n + 1);
    }

    const channel = supabase
      .channel("chat-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => receive(payload.new as Message, true)
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => receive(payload.new as Message, false)
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          const old = payload.old as Partial<Message>;
          if (!old.id) return;
          setMessages((prev) => prev.filter((m) => m.id !== old.id));
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reactions" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const old = payload.old as Partial<Reaction>;
            setReactions((prev) =>
              prev.filter(
                (r) => !(r.message_id === old.message_id && r.user_id === old.user_id)
              )
            );
            return;
          }
          const row = payload.new as Reaction;
          setReactions((prev) => [
            ...prev.filter(
              (r) => !(r.message_id === row.message_id && r.user_id === row.user_id)
            ),
            { message_id: row.message_id, user_id: row.user_id, kind: row.kind },
          ]);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          if (connectedBefore) void refreshLatest();
          connectedBefore = true;
        }
      });

    function onVisible() {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(() => void refreshLatest(), 300);
    }

    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [meId]);

  function flashNotice(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 2600);
  }

  function handleScroll() {
    const el = listRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    atBottom.current = near;
    setShowJump(!near);
    if (near) setUnseen(0);
  }

  async function deliver(message: LocalMessage) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        id: message.id,
        body: message.body,
        reply_to: message.reply_to,
      })
      .select(MESSAGE_COLUMNS)
      .single();

    if (error || !data) {
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...m, status: "failed" } : m))
      );
      return;
    }

    setMessages((prev) => mergeMessage(prev, data as Message));
  }

  async function send(text: string) {
    const message: LocalMessage = {
      id: crypto.randomUUID(),
      sender_id: meId,
      kind: "text",
      body: text,
      meta: null,
      reply_to: replyTo?.id ?? null,
      edited_at: null,
      deleted_at: null,
      created_at: new Date().toISOString(),
      status: "sending",
    };

    setMessages((prev) => mergeMessage(prev, message));
    setFresh((prev) => new Set(prev).add(message.id));
    setReplyTo(null);
    setScrollSignal((n) => n + 1);
    await deliver(message);
  }

    async function refreshAfterMedia() {
    const { data } = await createClient()
      .from("messages")
      .select(MESSAGE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);
    const latest = (data ?? []) as Message[];
    setMessages((prev) => mergeMany(prev, latest));
    setScrollSignal((n) => n + 1);
  }

      function mediaSent(row: Message) {
    if (Number.isNaN(Date.parse(row.created_at))) {
      console.warn("Media message came back without a valid created_at:", row);
      void refreshAfterMedia();
      return;
    }
    setMessages((prev) => mergeMessage(prev, row));
    setFresh((prev) => new Set(prev).add(row.id));
    setReplyTo(null);
    setScrollSignal((n) => n + 1);
  }

  function retry(message: LocalMessage) {
    const again: LocalMessage = { ...message, status: "sending" };
    setMessages((prev) => mergeMessage(prev, again));
    void deliver(again);
  }

  function discard(message: LocalMessage) {
    setMessages((prev) => prev.filter((m) => m.id !== message.id));
  }

  async function saveEdit(id: string, text: string) {
    const before = byId.get(id);
    setEditing(null);
    if (!before || before.body === text) return;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, body: text, edited_at: new Date().toISOString() } : m
      )
    );

    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .update({ body: text })
      .eq("id", id)
      .select(MESSAGE_COLUMNS)
      .single();

    if (error || !data) {
      setMessages((prev) => prev.map((m) => (m.id === id ? before : m)));
      flashNotice("Couldn't save that edit. Edits close after 15 minutes.");
      return;
    }

    setMessages((prev) => mergeMessage(prev, data as Message));
  }

  async function remove(message: LocalMessage) {
    setActiveId(null);
        const before = message;
    const isMedia = message.kind === "image" || message.kind === "voice";
    const mediaPath =
      isMedia && typeof message.meta?.path === "string"
        ? message.meta.path
        : null;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === message.id
          ? {
              ...m,
              body: null,
              meta: isMedia ? null : m.meta,
              deleted_at: new Date().toISOString(),
            }
          : m
      )
    );

    const supabase = createClient();
    const { error } = await supabase
      .from("messages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", message.id);

        if (error) {
      setMessages((prev) => prev.map((m) => (m.id === message.id ? before : m)));
      flashNotice("Couldn't delete that. Try again.");
      return;
    }

    if (mediaPath) void removeMedia(mediaPath);
  }

  async function react(message: LocalMessage, kind: string) {
    setActiveId(null);
    const supabase = createClient();
    const existing = reactions.find(
      (r) => r.message_id === message.id && r.user_id === meId
    );
    const others = (list: Reaction[]) =>
      list.filter((r) => !(r.message_id === message.id && r.user_id === meId));

    if (existing && existing.kind === kind) {
      setReactions((prev) => others(prev));
      await supabase
        .from("message_reactions")
        .delete()
        .eq("message_id", message.id)
        .eq("user_id", meId);
      return;
    }

    setReactions((prev) => [
      ...others(prev),
      { message_id: message.id, user_id: meId, kind },
    ]);
    await supabase
      .from("message_reactions")
      .upsert({ message_id: message.id, kind }, { onConflict: "message_id,user_id" });
  }

  function startReply(message: LocalMessage) {
    setEditing(null);
    setReplyTo(message);
    setActiveId(null);
    setFocusSignal((n) => n + 1);
  }

  function startEdit(message: LocalMessage) {
    setReplyTo(null);
    setEditing(message);
    setActiveId(null);
  }

  function cancelCompose() {
    setReplyTo(null);
    setEditing(null);
  }

  function jumpTo(id: string) {
    const el = document.getElementById(`msg-${id}`);
    if (!el) {
      flashNotice("That message is further back.");
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlashId(id);
    setTimeout(() => setFlashId(null), 1400);
  }

  async function loadEarlier() {
    const oldest = messages[0];
    const el = listRef.current;
    if (!oldest || !el) return;

    setLoadingMore(true);
    const supabase = createClient();

    const { data } = await supabase
      .from("messages")
      .select(MESSAGE_COLUMNS)
      .lt("created_at", oldest.created_at)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    const older = (data ?? []) as Message[];
    const ids = older.map((m) => m.id);

    const { data: rx } = ids.length
      ? await supabase
          .from("message_reactions")
          .select("message_id, user_id, kind")
          .in("message_id", ids)
      : { data: [] };

    restoreFrom.current = el.scrollHeight;
    setMessages((prev) => mergeMany(prev, older));
    setReactions((prev) => [...prev, ...((rx ?? []) as Reaction[])]);
    setHasMore(older.length === PAGE_SIZE);
    setLoadingMore(false);
  }

  const composerReplyName = replyTo
    ? replyTo.sender_id === meId
      ? "yourself"
      : partnerName
    : partnerName;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col">
      <header className="shrink-0 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-br from-[#d98593] to-plum font-display text-lg text-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_12px_-4px_rgba(74,31,61,0.5)]">
            {partnerName.charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-2xl leading-tight text-canvas">
              {partnerName}
            </h1>
            <p className="text-xs text-canvas/60">Just the two of you</p>
          </div>
        </div>
      </header>

        <div className="relative min-h-0 flex-1">
        <div aria-hidden="true" className="chat-backdrop text-canvas">
          <span className="chat-orb chat-orb-a" />
          <span className="chat-orb chat-orb-b" />
          <span className="chat-orb chat-orb-c" />
        </div>
        <div
          ref={listRef}
          onScroll={handleScroll}
          onClick={() => setActiveId(null)}
          role="log"
          aria-live="polite"
          className="scrollbar-none relative z-10 h-full overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-4 pt-2"        >
          <div ref={contentRef} className="flex min-h-full flex-col">
            {hasMore && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={loadEarlier}
                  disabled={loadingMore}
                  className="rounded-full bg-canvas/10 px-4 py-1.5 text-xs text-canvas ring-1 ring-canvas/15 disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "Earlier messages"}
                </button>
              </div>
            )}

            {messages.length === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
                <MoodFace mood={null} size={72} />
                <div>
                  <p className="font-display text-xl text-canvas">
                    Say hello to {partnerName}
                  </p>
                  <p className="mt-1 text-sm text-canvas/60">
                    This is a space for just the two of you.
                  </p>
                  <p className="mt-3 text-xs text-canvas/50">
                    Double tap or swipe a message to reply.
                  </p>
                </div>
              </div>
            )}

            {messages.map((m, index) => {
              const prev = messages[index - 1];
              const newDay = !prev || !sameDay(prev.created_at, m.created_at);
              const grouped =
                Boolean(prev) &&
                !newDay &&
                prev.sender_id === m.sender_id &&
                Date.parse(m.created_at) - Date.parse(prev.created_at) <
                  5 * 60 * 1000;

              const target = m.reply_to ? byId.get(m.reply_to) : undefined;
              const mine = m.sender_id === meId;
              const replyName = target
                ? target.sender_id === meId
                  ? "You"
                  : partnerName
                : partnerName;
                const canEdit =
                mine &&
                m.kind === "text" &&
                !m.deleted_at &&
                !m.status &&
                now > 0 &&
                now - Date.parse(m.created_at) < EDIT_WINDOW_MS;

              return (
                <div key={m.id} data-ts={m.created_at}>
                  {newDay && (
                    <div className="my-4 flex justify-center">
                      <span className="rounded-full bg-canvas/10 px-3 py-1 text-xs text-canvas/70 ring-1 ring-canvas/10">
                        {dayLabel(m.created_at, now)}
                      </span>
                    </div>
                  )}
                  <MessageRow
                    message={m}
                    mine={mine}
                    grouped={grouped}
                    fresh={fresh.has(m.id)}
                    flash={flashId === m.id}
                    active={activeId === m.id}
                    canEdit={canEdit}
                    meId={meId}
                    reactions={reactionsByMessage.get(m.id) ?? []}
                    replyTarget={target}
                    replyName={replyName}
                    onToggle={(id) =>
                      setActiveId((cur) => (cur === id ? null : id))
                    }
                    onReply={startReply}
                    onEdit={startEdit}
                    onDelete={remove}
                    onReact={react}
                    onJump={jumpTo}
                    onRetry={retry}
                    onDiscard={discard}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <ChatScrollbar scrollRef={listRef} contentRef={contentRef} now={now} />

        <AnimatePresence>
          {notice && (
            <motion.div
              key="notice"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="paper pointer-events-none absolute inset-x-6 top-2 z-30 rounded-2xl! px-4 py-2.5 text-center text-sm text-plum"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showJump && (
            <motion.button
              key="jump"
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={() => {
                setScrollSignal((n) => n + 1);
                setUnseen(0);
              }}
              className="key absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 px-4 py-2 text-xs"
            >
              <ArrowDown size={14} />
              {unseen > 0 ? `${unseen} new` : "Latest"}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <Composer
        key={editing?.id ?? "compose"}
        replyTo={replyTo}
        replyName={composerReplyName}
        meId={meId}
        editing={editing}
        focusSignal={focusSignal}
        onMediaSent={mediaSent}
        onSend={(text) => void send(text)}
        onSaveEdit={(id, text) => void saveEdit(id, text)}
        onCancel={cancelCompose}
      />
    </div>
  );
}