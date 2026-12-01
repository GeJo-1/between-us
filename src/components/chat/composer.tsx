"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CornerUpLeft, Pencil, SendHorizontal, X } from "lucide-react";
import { MediaActions } from "@/components/chat/media-actions";
import { previewText, type LocalMessage, type Message } from "@/lib/chat";

type Props = {
  meId: string;
  replyTo: LocalMessage | null;
  replyName: string;
  editing: LocalMessage | null;
  focusSignal: number;
  onSend: (text: string) => void;
  onSaveEdit: (id: string, text: string) => void;
  onMediaSent: (message: Message) => void;
  onCancel: () => void;
};

export function Composer({
  meId,
  replyTo,
  replyName,
  editing,
  focusSignal,
  onSend,
  onSaveEdit,
  onMediaSent,
  onCancel,
}: Props) {
  const [draft, setDraft] = useState(editing?.body ?? "");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (focusSignal === 0 && !editing) return;
    inputRef.current?.focus();
  }, [focusSignal, editing]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  function submit() {
    const text = draft.trim();
    if (!text) return;
    if (editing) {
      onSaveEdit(editing.id, text);
    } else {
      onSend(text);
    }
    setDraft("");
  }

  const banner = editing ?? replyTo;

  return (
    <div className="shrink-0 px-3 pb-[calc(4.5rem+max(0.5rem,env(safe-area-inset-bottom)))] pt-2 has-[textarea:focus]:pb-2">      <AnimatePresence initial={false}>
        {banner && (
          <motion.div
            key={editing ? "editing" : "replying"}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mb-2 flex items-center gap-2.5 rounded-2xl bg-canvas/10 px-3 py-2 text-sm text-canvas ring-1 ring-canvas/15">
              {editing ? <Pencil size={16} /> : <CornerUpLeft size={16} />}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-canvas/60">
                  {editing ? "Editing message" : `Replying to ${replyName}`}
                </p>
                <p className="truncate">{previewText(banner, 60)}</p>
              </div>
              <button
                type="button"
                aria-label="Cancel"
                onClick={onCancel}
                className="shrink-0 p-1"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="paper flex items-end gap-2 rounded-[1.75rem]! p-1.5">
        {!editing && (
          <MediaActions
            meId={meId}
            replyToId={replyTo?.id ?? null}
            onSent={onMediaSent}
          />
        )}
        <textarea
          ref={inputRef}
          data-chat-input
          rows={1}
          value={draft}
          maxLength={4000}
          placeholder="Say something kind"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            const touchDevice = window.matchMedia("(pointer: coarse)").matches;
            if (event.key === "Enter" && !event.shiftKey && !touchDevice) {
              event.preventDefault();
              submit();
            }
          }}
          className={`max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-muted/70 ${
            editing ? "pl-2.5" : "pl-1"
          }`}
        />
        <button
          type="button"
          aria-label={editing ? "Save edit" : "Send message"}
          disabled={!draft.trim()}
          onClick={submit}
          className="key-plum flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-50"
        >
          {editing ? <Check size={20} /> : <SendHorizontal size={20} />}
        </button>
      </div>
    </div>
  );
}