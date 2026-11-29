export const MOODS = [
  { key: "happy", label: "Happy" },
  { key: "good", label: "Good" },
  { key: "okay", label: "Okay" },
  { key: "tired", label: "Tired" },
  { key: "stressed", label: "Stressed" },
  { key: "overwhelmed", label: "Overwhelmed" },
  { key: "sad", label: "Sad" },
  { key: "excited", label: "Excited" },
  { key: "grateful", label: "Grateful" },
] as const;

export function getMood(key: string) {
  return MOODS.find((mood) => mood.key === key);
}