"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sparkles, Sun } from "lucide-react";

/** Obsidian = dark, Porcelain = light, Aurora = dark with a gradient background. */
type Theme = "dark" | "light" | "aurora";
const ORDER: Theme[] = ["dark", "light", "aurora"];
const NAME: Record<Theme, string> = { dark: "Obsidian Dark", light: "Porcelain Light", aurora: "Aurora Gradient" };
const read = (): Theme => (document.documentElement.dataset.bg === "aurora" ? "aurora" : document.documentElement.dataset.theme === "light" ? "light" : "dark");
const subscribe = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-bg"] });
  return () => o.disconnect();
};

export function applyTheme(t: Theme) {
  const el = document.documentElement;
  el.dataset.theme = t === "light" ? "light" : "dark";
  if (t === "aurora") el.dataset.bg = "aurora"; else delete el.dataset.bg;
  try { localStorage.setItem("branly-theme", t); } catch { /* storage blocked */ }
}

export function toggleTheme() {
  applyTheme(ORDER[(ORDER.indexOf(read()) + 1) % ORDER.length]);
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  const Icon = { dark: Moon, light: Sun, aurora: Sparkles }[theme];
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Theme: ${NAME[theme]}. Switch to ${NAME[next]}`}
      title={`${NAME[theme]} · click for ${NAME[next]}`}
      className="inline-flex size-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink2 transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Icon className="size-4" />
    </button>
  );
}
