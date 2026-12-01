import { getMood } from "@/lib/moods";
import { getStatus } from "@/lib/statuses";
import { AFFECTIONS } from "@/lib/affection";

export type Message = {
  id: string;
  sender_id: string;
  kind: "text" | "checkin" | "status" | "affection" | "image" | "voice";
  body: string | null;
  meta: Record<string, unknown> | null;
  reply_to: string | null;
  edited_at: string | null;
  deleted_at: string | null;
  created_at: string;
};

export type LocalMessage = Message & { status?: "sending" | "failed" };

export type Reaction = { message_id: string; user_id: string; kind: string };

export type CheckInMeta = {
  mood: string;
  energy: number | null;
  note: string | null;
};

export type StatusMeta = {
  status: string;
  note: string | null;
  expires_at: string | null;
};

export const REACTIONS = [
  { key: "heart", label: "Love" },
  { key: "laugh", label: "Haha" },
  { key: "like", label: "Like" },
  { key: "cheer", label: "Cheers" },
  { key: "sad", label: "Sad" },
] as const;

export const MESSAGE_COLUMNS =
  "id, sender_id, kind, body, meta, reply_to, edited_at, deleted_at, created_at";

export const PAGE_SIZE = 60;
export const EDIT_WINDOW_MS = 15 * 60 * 1000;

const timeZone = "Africa/Accra";

function dayKey(date: Date) {
  if (Number.isNaN(date.getTime())) return "invalid";
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(date);
}

export function timeLabel(iso: string) {
    if (Number.isNaN(Date.parse(iso))) return "";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  })
    .format(new Date(iso))
    .toLowerCase();
}

export function sameDay(a: string, b: string) {
  return dayKey(new Date(a)) === dayKey(new Date(b));
}

export function dayLabel(iso: string, now: number) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  if (now > 0) {
    const key = dayKey(date);
    if (key === dayKey(new Date(now))) return "Today";
    if (key === dayKey(new Date(now - 24 * 60 * 60 * 1000))) return "Yesterday";
  }

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  }).format(date);
}

export function snippet(body: string | null, max = 80) {
  if (!body) return "";
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}...` : flat;
}

export function readCheckIn(meta: Message["meta"]): CheckInMeta | null {
  if (!meta || typeof meta.mood !== "string") return null;
  return {
    mood: meta.mood,
    energy: typeof meta.energy === "number" ? meta.energy : null,
    note: typeof meta.note === "string" && meta.note ? meta.note : null,
  };
}

export function readStatus(meta: Message["meta"]): StatusMeta | null {
  if (!meta || typeof meta.status !== "string") return null;
  return {
    status: meta.status,
    note: typeof meta.note === "string" && meta.note ? meta.note : null,
    expires_at: typeof meta.expires_at === "string" ? meta.expires_at : null,
  };
}

export type ImageMeta = {
  path: string;
  width: number | null;
  height: number | null;
};

export type VoiceMeta = { path: string; seconds: number };

export function readImage(meta: Message["meta"]): ImageMeta | null {
  if (!meta || typeof meta.path !== "string") return null;
  return {
    path: meta.path,
    width: typeof meta.width === "number" ? meta.width : null,
    height: typeof meta.height === "number" ? meta.height : null,
  };
}

export function readVoice(meta: Message["meta"]): VoiceMeta | null {
  if (!meta || typeof meta.path !== "string") return null;
  return {
    path: meta.path,
    seconds:
      typeof meta.seconds === "number" && meta.seconds > 0 ? meta.seconds : 0,
  };
}

export function durationLabel(total: number) {
  const s = Math.max(0, Math.round(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function readAffection(meta: Message["meta"]): string | null {
  if (!meta || typeof meta.affection !== "string") return null;
  return meta.affection;
}

export function previewText(
  message: Pick<Message, "kind" | "body" | "meta">,
  max = 80
) {
  if (message.kind === "checkin") {
    const info = readCheckIn(message.meta);
    const label = info ? getMood(info.mood)?.label : null;
    return label ? `Mood: ${label}` : "Mood update";
  }

    if (message.kind === "status") {
    const info = readStatus(message.meta);
    const label = info ? getStatus(info.status)?.label : null;
    return label ? `Status: ${label}` : "Status update";
  }

  if (message.kind === "affection") {
    const key = readAffection(message.meta);
    const label = AFFECTIONS.find((item) => item.key === key)?.label;
        return label ? `Affection: ${label}` : "Affection";
  }

  if (message.kind === "image") return "Photo";

  if (message.kind === "voice") {
    const info = readVoice(message.meta);
    return info && info.seconds > 0
      ? `Voice note (${durationLabel(info.seconds)})`
      : "Voice note";
  }

  return snippet(message.body, max);
}

export function mergeMessage(
  list: LocalMessage[],
  incoming: LocalMessage
): LocalMessage[] {
  if (Number.isNaN(Date.parse(incoming.created_at))) {
    console.warn("Ignored a message with a bad created_at:", incoming);
    return list;
  }
  const index = list.findIndex((m) => m.id === incoming.id);
  const next = index === -1 ? [...list, incoming] : list.slice();
  if (index !== -1) next[index] = { ...incoming };
  return next.sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
}

export function mergeMany(list: LocalMessage[], incoming: LocalMessage[]) {
  return incoming.reduce((acc, message) => mergeMessage(acc, message), list);
}