export const THEMES = [
  {
    key: "evening",
    name: "Evening",
    blurb: "Deep plum with a warm glow",
    bar: "#2a0f24",
    preview: {
      canvas: "linear-gradient(160deg, #4a1f3d, #2a0f24)",
      card: "#fffdf8",
      accent: "#4a1f3d",
      line: "#eadfd3",
      orb: "radial-gradient(circle at 35% 30%, #ffe3a3, #f4a95a)",
    },
  },
  {
    key: "rose",
    name: "Rosé Letters",
    blurb: "Dusty rose and cream, paper and flowers",
    bar: "#f6e7df",
    preview: {
      canvas: "linear-gradient(160deg, #f8e9e1, #efd0cc)",
      card: "#fffaf6",
      accent: "#85364f",
      line: "#f0dcd8",
      orb: "radial-gradient(circle at 35% 30%, #fde0e5, #ee94a8)",
    },
  },
  {
    key: "midnight",
    name: "Midnight Garden",
    blurb: "Plum and lavender under a moon",
    bar: "#160c2a",
    preview: {
      canvas: "linear-gradient(160deg, #2a1038, #160c2a)",
      card: "#f8f3fb",
      accent: "#5b2352",
      line: "#e4dbee",
      orb: "radial-gradient(circle at 35% 30%, #ffffff, #c9b6e6)",
    },
  },
  {
    key: "sunday",
    name: "Sunday Morning",
    blurb: "Oat, ivory and sage in soft sunlight",
    bar: "#f3ead9",
    preview: {
      canvas: "linear-gradient(160deg, #f6edd9, #e6dcc4)",
      card: "#fcf9f1",
      accent: "#52614a",
      line: "#e9e2d0",
      orb: "radial-gradient(circle at 35% 30%, #fff3c4, #f1cf84)",
    },
  },
  {
    key: "coastal",
    name: "Coastal Daydream",
    blurb: "Seafoam, mist and sand with slow waves",
    bar: "#cfe9ec",
    preview: {
      canvas: "linear-gradient(160deg, #cfe9ec, #f1e8d6)",
      card: "#fbfdfd",
      accent: "#1f5f70",
      line: "#dbe8ea",
      orb: "radial-gradient(circle at 35% 30%, #ffffff, #9fd3d6)",
    },
  },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];

export const DEFAULT_THEME: ThemeKey = "evening";

export function isThemeKey(
  value: string | null | undefined
): value is ThemeKey {
  return THEMES.some((theme) => theme.key === value);
}

export function themeInfo(key: ThemeKey) {
  return THEMES.find((theme) => theme.key === key) ?? THEMES[0];
}