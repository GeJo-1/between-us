"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import {
  Check,
  Copy,
  CornerUpLeft,
  Eraser,
  ListChecks,
  Pencil,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { EventContent, eventTone } from "@/components/chat/event-content";
import { MediaContent } from "@/components/chat/media-content";
import { ReactionIcon } from "@/components/chat/reaction-icon";
import {
  REACTIONS,
  previewText,
  timeLabel,
  type LocalMessage,
  type Reaction,
} from "@/lib/chat";

function ActionButton({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 transition active:scale-95 ${
        danger ? "text-rose" : "text-plum"
      }`}
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

function Toolbar({
  message,
  mine,
  isEvent,
  canEdit,
  mineReaction,
  onReact,
  onReply,
  onEdit,
  onDelete,
  onClear,
  onSelect,
  onClose,
}: {
  message: LocalMessage;
  mine: boolean;
  isEvent: boolean;
  canEdit: boolean;
  mineReaction: string | undefined;
  onReact: (message: LocalMessage, kind: string) => void;
  onReply: (message: LocalMessage) => void;
  onEdit: (message: LocalMessage) => void;
  onDelete: (message: LocalMessage) => void;
  onClear: (message: LocalMessage) => void;
  onSelect: (message: LocalMessage) => void;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <motion.div
      onClick={(event) => event.stopPropagation()}
      initial={{ opacity: 0, y: -6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      className="paper mt-2 flex flex-col gap-1.5 rounded-2xl! p-2"
    >
      <div className="flex items-center gap-1">
        {REACTIONS.map((reaction) => (
          <button
            key={reaction.key}
            type="button"
            aria-label={reaction.label}
            onClick={() => onReact(message, reaction.key)}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-90 ${
              mineReaction === reaction.key ? "bg-blush ring-2 ring-rose" : "well"
            }`}
          >
            <ReactionIcon kind={reaction.key} size={18} />
          </button>
        ))}
      </div>

      {confirming ? (
        <div className="flex items-center justify-between gap-2 px-1 text-xs">
          <span className="text-ink">Delete this message?</span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full px-3 py-1.5 text-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onDelete(message)}
              className="chip-on rounded-full px-3 py-1.5 font-medium"
            >
              Delete
            </button>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <ActionButton
            icon={CornerUpLeft}
            label="Reply"
            onClick={() => onReply(message)}
          />
          <ActionButton
            icon={Eraser}
            label="Clear"
            onClick={() => onClear(message)}
          />
          <ActionButton
            icon={ListChecks}
            label="Select"
            onClick={() => onSelect(message)}
          />
          {message.kind === "text" && (
            <ActionButton
              icon={Copy}
              label="Copy"
              onClick={() => {
                void navigator.clipboard?.writeText(message.body ?? "");
                onClose();
              }}
            />
          )}
          {!isEvent && mine && canEdit && (
            <ActionButton
              icon={Pencil}
              label="Edit"
              onClick={() => onEdit(message)}
            />
          )}
          {!isEvent && mine && (
            <ActionButton
              icon={Trash2}
              label="Delete"
              danger
              onClick={() => setConfirming(true)}
            />
          )}
        </div>
      )}
    </motion.div>
  );
}

type Props = {
  message: LocalMessage;
  mine: boolean;
  grouped: boolean;
  fresh: boolean;
  flash: boolean;
  active: boolean;
  canEdit: boolean;
  meId: string;
  reactions: Reaction[];
  replyTarget: LocalMessage | undefined;
  replyName: string;
  onToggle: (id: string) => void;
  onReply: (message: LocalMessage) => void;
  onEdit: (message: LocalMessage) => void;
  onDelete: (message: LocalMessage) => void;
  onReact: (message: LocalMessage, kind: string) => void;
  onJump: (id: string) => void;
  onRetry: (message: LocalMessage) => void;
  onDiscard: (message: LocalMessage) => void;
  selecting: boolean;
  selected: boolean;
  onClear: (message: LocalMessage) => void;
  onSelect: (id: string) => void;
  onStartSelect: (message: LocalMessage) => void;
};

export function MessageRow({
  message: m,
  mine,
  grouped,
  fresh,
  flash,
  active,
  canEdit,
  meId,
  reactions,
  replyTarget,
  replyName,
  onToggle,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onJump,
  onRetry,
  onDiscard,
  selecting,
  selected,
  onClear,
  onSelect,
  onStartSelect,
}: Props) {
  const x = useMotionValue(0);
  const replyOpacity = useTransform(x, [0, 44], [0, 1]);
  const replyScale = useTransform(x, [0, 44], [0.5, 1]);
  const dragged = useRef(false);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(tapTimer.current);
  }, []);

  const isEvent =
    m.kind === "checkin" || m.kind === "status" || m.kind === "affection";
  const isMedia = m.kind === "image" || m.kind === "voice";
  const deleted = Boolean(m.deleted_at);
  const replyId = m.reply_to;
  const mineReaction = reactions.find((r) => r.user_id === meId)?.kind;

  const chips = REACTIONS.map((reaction) => {
    const list = reactions.filter((r) => r.kind === reaction.key);
    return {
      kind: reaction.key,
      count: list.length,
      mineSelected: list.some((r) => r.user_id === meId),
    };
  }).filter((chip) => chip.count > 0);

  let quoteText = "Earlier message";
  if (replyTarget) {
    quoteText = replyTarget.deleted_at
      ? "Message deleted"
      : previewText(replyTarget, 60);
  }

  function handleTap() {
    const at = Date.now();

    if (at - lastTap.current < 300) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      if (!deleted && !m.status) onReply(m);
      return;
    }

    lastTap.current = at;
    clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => onToggle(m.id), 260);
  }

  return (
    <motion.div
      id={`msg-${m.id}`}
      initial={fresh ? { opacity: 0, y: 10, scale: 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={`flex flex-col ${mine ? "items-end" : "items-start"} ${
        grouped ? "mt-1" : "mt-4"
      }`}
    >
      <div
        className="relative flex max-w-[82%]"
        style={
          isEvent
            ? ({ "--event-tone": eventTone(m) } as React.CSSProperties)
            : undefined
        }
      >
        {selecting && (
          <>
            <button
              type="button"
              aria-label={selected ? "Deselect message" : "Select message"}
              aria-pressed={selected}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(m.id);
              }}
              className="absolute inset-0 z-30 rounded-[1.25rem]"
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -right-1.5 -top-1.5 z-40 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-canvas/40 ${
                selected ? "bg-rose text-cream" : "bg-paper text-transparent"
              }`}
            >
              <Check size={14} strokeWidth={3} />
            </span>
          </>
        )}

        <motion.span
          aria-hidden="true"
          style={{ opacity: replyOpacity, scale: replyScale }}
          className="absolute left-2 top-1/2 -translate-y-1/2 text-canvas/70"
        >
          <CornerUpLeft size={18} />
        </motion.span>

        <motion.div
          style={{ x }}
          drag={selecting ? false : "x"}
          dragDirectionLock
          dragMomentum={false}
          dragConstraints={{ left: 0, right: 64 }}
          dragElastic={0.12}
          dragSnapToOrigin
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={(_, info) => {
            const far = info.offset.x > 44;
            const flick = info.offset.x > 24 && info.velocity.x > 450;
            if ((far || flick) && !deleted && !m.status && !selecting) {
              navigator.vibrate?.(8);
              onReply(m);
            }
            setTimeout(() => {
              dragged.current = false;
            }, 0);
          }}
          onClick={(event) => {
            event.stopPropagation();
            if (selecting || dragged.current) return;
            handleTap();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              if (selecting) onSelect(m.id);
              else onToggle(m.id);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={isEvent ? "Activity options" : "Message options"}
          className={`relative z-10 cursor-pointer select-none rounded-[1.25rem] px-3.5 py-2 text-[15px] leading-snug outline-offset-2 ${
            isEvent
              ? "event-card"
              : mine
                ? "bubble-me rounded-br-md"
                : "bubble-them rounded-bl-md"
          } ${
            selected ? "ring-2 ring-rose ring-offset-2 ring-offset-transparent" : ""
          } ${m.status === "sending" ? "opacity-70" : ""} ${
            flash ? "outline-2 outline-rose" : ""
          }`}
        >
          {replyId && !deleted && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onJump(replyId);
              }}
              className={`mb-1.5 block w-full rounded-xl border-l-[3px] px-2.5 py-1.5 text-left text-xs ${
                mine
                  ? "border-cream/70 bg-white/15 text-cream/90"
                  : "border-plum bg-plum/10 text-ink"
              }`}
            >
              <span className="block font-medium">{replyName}</span>
              <span className="block truncate opacity-80">{quoteText}</span>
            </button>
          )}

          {isEvent ? (
            <EventContent message={m} />
          ) : isMedia && !deleted ? (
            <MediaContent message={m} />
          ) : deleted ? (
            <span className="italic opacity-70">Message deleted</span>
          ) : (
            <span className="whitespace-pre-wrap wrap-break-word">{m.body}</span>
          )}

          {!isEvent && (
            <span className="ml-2 inline-block translate-y-0.5 whitespace-nowrap text-[10px] opacity-60">
              {m.status === "sending"
                ? "Sending..."
                : `${m.edited_at && !deleted ? "edited " : ""}${timeLabel(m.created_at)}`}
            </span>
          )}
        </motion.div>
      </div>

      {chips.length > 0 && !deleted && (
        <div className={`relative z-20 -mt-2 flex gap-1 ${mine ? "pr-2" : "pl-2"}`}>
          {chips.map((chip) => (
            <button
              key={chip.kind}
              type="button"
              onClick={() => onReact(m, chip.kind)}
              className={`flex items-center gap-1 rounded-full bg-paper px-1.5 py-0.5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.35)] ring-1 ${
                chip.mineSelected ? "ring-rose" : "ring-line"
              }`}
            >
              <ReactionIcon kind={chip.kind} size={14} />
              {chip.count > 1 && (
                <span className="text-[11px] text-muted">{chip.count}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {m.status === "failed" && (
        <div className="mt-1 flex items-center gap-3 text-xs text-rose">
          <span>Not sent</span>
          <button
            type="button"
            onClick={() => onRetry(m)}
            className="flex items-center gap-1 underline"
          >
            <RotateCcw size={12} />
            Retry
          </button>
          <button
            type="button"
            onClick={() => onDiscard(m)}
            className="underline"
          >
            Discard
          </button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {active && !deleted && !m.status && !selecting && (
          <Toolbar
            message={m}
            mine={mine}
            isEvent={isEvent}
            canEdit={canEdit}
            mineReaction={mineReaction}
            onReact={onReact}
            onReply={onReply}
            onEdit={onEdit}
            onDelete={onDelete}
            onClear={onClear}
            onSelect={onStartSelect}
            onClose={() => onToggle(m.id)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}