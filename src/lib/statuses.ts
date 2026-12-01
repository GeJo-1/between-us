export const STATUSES = [
  { key: "free_to_talk", label: "Free to talk", tone: "#7fb89a" },
  { key: "can_i_call_you", label: "Can I call you?", tone: "#6fb7c4" },
  { key: "heading_home", label: "Heading home", tone: "#79a6e0" },
  { key: "got_home_safely", label: "Got home safely", tone: "#82c99b" },
  { key: "got_to_work", label: "Just got to work", tone: "#c9a36f" },
  { key: "working", label: "Working", tone: "#8fa8d4" },
  { key: "busy", label: "Busy", tone: "#e39a8a" },
  { key: "resting", label: "Resting", tone: "#b9a8dc" },
  { key: "out_and_about", label: "Out and about", tone: "#e8b86e" },
  { key: "quiet_time", label: "Need quiet time", tone: "#9aa7b8" },
  { key: "long_day", label: "Long day", tone: "#c98fa3" },
  { key: "going_to_sleep", label: "Going to sleep", tone: "#7c6fb0" },
] as const;

export const DURATIONS = [
  { key: "1h", label: "1 hour" },
  { key: "3h", label: "3 hours" },
  { key: "day", label: "Rest of the day" },
] as const;

export type DurationKey = (typeof DURATIONS)[number]["key"];

export function getStatus(key: string) {
  return STATUSES.find((status) => status.key === key);
}

export function expiryFor(duration: DurationKey) {
  const now = new Date();
  if (duration === "1h") return new Date(now.getTime() + 60 * 60 * 1000);
  if (duration === "3h") return new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const endOfDay = new Date(now);
  endOfDay.setUTCHours(24, 0, 0, 0);
  return endOfDay;
}