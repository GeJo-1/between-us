"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isThemeKey } from "@/lib/themes";

export async function setTheme(
  theme: string
): Promise<{ ok: true } | { error: string }> {
  if (!isThemeKey(theme)) {
    return { error: "That theme doesn't exist." };
  }

  const store = await cookies();
  store.set("theme", theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
  return { ok: true };
}