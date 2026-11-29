"use client";

import { useEffect, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { THEMES, themeInfo, type ThemeKey } from "@/lib/themes";
import { setTheme } from "@/app/theme-actions";

export function ThemePicker({ current }: { current: ThemeKey }) {
  const [active, setActive] = useState<ThemeKey>(current);
  const [, startTransition] = useTransition();

  useEffect(() => {
    document.documentElement.dataset.theme = active;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", themeInfo(active).bar);
  }, [active]);

  function choose(key: ThemeKey) {
    if (key === active) return;
    setActive(key);
    startTransition(async () => {
      await setTheme(key);
    });
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="grid grid-cols-2 gap-3"
    >
      {THEMES.map((theme) => {
        const selected = active === theme.key;

        return (
          <button
            key={theme.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => choose(theme.key)}
            className="overflow-hidden rounded-2xl bg-paper text-left transition active:scale-[0.97] [&:last-child:nth-child(odd)]:col-span-2"
            style={{
              boxShadow: selected
                ? `0 0 0 2px ${theme.preview.accent}, 0 8px 16px -8px rgba(0,0,0,0.35)`
                : "0 0 0 1px rgba(0,0,0,0.08), 0 6px 12px -8px rgba(0,0,0,0.3)",
            }}
          >
            <span
              className="relative block h-24"
              style={{ background: theme.preview.canvas }}
            >
              <span
                className="absolute right-3 top-3 h-6 w-6 rounded-full"
                style={{ background: theme.preview.orb }}
              />
              <span
                className="absolute inset-x-3 bottom-3 block rounded-xl p-2"
                style={{ background: theme.preview.card }}
              >
                <span
                  className="block h-2 w-10 rounded-full"
                  style={{ background: theme.preview.accent }}
                />
                <span
                  className="mt-1.5 block h-1.5 w-16 rounded-full"
                  style={{ background: theme.preview.line }}
                />
              </span>
              {selected && (
                <span className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-ink shadow">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </span>

            <span className="block px-3 py-2.5">
              <span className="block text-sm font-medium text-plum">
                {theme.name}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">
                {theme.blurb}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}