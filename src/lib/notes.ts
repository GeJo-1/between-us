export const NOTE_MAX = 600;

export const NOTE_STARTERS = [
  "Good morning, ",
  "Proud of you. ",
  "Today, remember ",
] as const;

export function noteDateKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Africa/Accra",
  }).format(now);
}