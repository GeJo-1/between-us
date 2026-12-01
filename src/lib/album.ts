export const ALBUM_CATEGORIES = [
  { key: "little_moments", label: "Little moments" },
  { key: "beautiful_things", label: "Beautiful things" },
  { key: "funny_moments", label: "Funny moments" },
  { key: "places", label: "Places" },
  { key: "food", label: "Food" },
  { key: "us", label: "Us" },
  { key: "random_finds", label: "Random finds" },
] as const;

export const MAX_PHOTOS = 6;
export const CAPTION_MAX = 500;
export const LOCATION_MAX = 80;

export function categoryLabel(key: string | null) {
  return ALBUM_CATEGORIES.find((c) => c.key === key)?.label ?? null;
}

const timeZone = "Africa/Accra";

export function formatWhen(iso: string) {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(date);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  })
    .format(date)
    .toLowerCase();
  return `${day} · ${time}`;
}
export function monthKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function monthLabel(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(iso));
}

export function splitColumns<T extends { height: number }>(items: T[]) {
  const cols: [T[], T[]] = [[], []];
  const heights = [0, 0];
  for (const item of items) {
    const i = heights[0] <= heights[1] ? 0 : 1;
    cols[i].push(item);
    heights[i] += item.height;
  }
  return cols;
}
export function shortDay(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone,
  }).format(new Date(iso));
}