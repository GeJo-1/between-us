export const BUCKET_CATEGORIES = [
  { key: "places", label: "Places to go" },
  { key: "food", label: "Food & drink" },
  { key: "adventures", label: "Adventures" },
  { key: "learning", label: "Learn something" },
  { key: "home", label: "Home & life" },
  { key: "events", label: "Events" },
  { key: "other", label: "Other" },
] as const;

export const BUCKET_STATUSES = [
  { key: "planned", label: "Planned" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
] as const;

export type BucketStatus = (typeof BUCKET_STATUSES)[number]["key"];

export const TITLE_MAX = 120;
export const NOTE_MAX = 300;

export function bucketCategoryLabel(key: string) {
  return BUCKET_CATEGORIES.find((c) => c.key === key)?.label ?? "Other";
}

export function nextStatus(status: BucketStatus): BucketStatus {
  if (status === "planned") return "in_progress";
  if (status === "in_progress") return "done";
  return "planned";
}