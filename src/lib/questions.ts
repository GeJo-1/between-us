export const QUESTION_CATEGORIES = [
  { key: "playful", label: "Playful" },
  { key: "deep", label: "Deep" },
  { key: "memories", label: "Memories" },
  { key: "dreams", label: "Dreams" },
  { key: "values", label: "Values" },
  { key: "random", label: "Random" },
] as const;

export const ANSWER_MAX = 1500;

export function questionCategoryLabel(key: string | null | undefined) {
  return QUESTION_CATEGORIES.find((c) => c.key === key)?.label ?? null;
}

export function dayName(day: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}