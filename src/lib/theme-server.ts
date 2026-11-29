import { cookies } from "next/headers";
import { DEFAULT_THEME, isThemeKey, type ThemeKey } from "@/lib/themes";

export async function getTheme(): Promise<ThemeKey> {
  const store = await cookies();
  const value = store.get("theme")?.value;
  return isThemeKey(value) ? value : DEFAULT_THEME;
}