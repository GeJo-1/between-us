import { noteDateKey } from "@/lib/notes";

export const NOTE_BODY_MAX = 5000;
export const NOTE_TITLE_MAX = 80;

export const STATIONERY = [
  { key: "cream", label: "Cream" },
  { key: "white", label: "Plain" },
  { key: "blush", label: "Blush" },
  { key: "sage", label: "Sage" },
  { key: "night", label: "Night" },
] as const;

export const NOTE_CATEGORIES = [
  { key: "good_morning", label: "Good morning" },
  { key: "before_work", label: "Before work" },
  { key: "thinking_of_you", label: "Thinking of you" },
  { key: "just_because", label: "Just because" },
  { key: "appreciation", label: "Appreciation" },
  { key: "encouragement", label: "Encouragement" },
  { key: "goodnight", label: "Goodnight" },
  { key: "on_my_mind", label: "On my mind" },
  { key: "special_occasions", label: "Special occasions" },
] as const;

export function noteCategoryLabel(key: string | null) {
  return NOTE_CATEGORIES.find((c) => c.key === key)?.label ?? null;
}

export function dayAfter(key: string) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function todayAndTomorrow() {
  const today = noteDateKey();
  return { today, tomorrow: dayAfter(today) };
}