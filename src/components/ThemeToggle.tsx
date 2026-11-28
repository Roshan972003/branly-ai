"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";
const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
const subscribe = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};

export function toggleTheme() {
  const next: Theme = read() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("branly-theme", next); } catch { /* storage blocked */ }
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${next === "light" ? "Porcelain Light" : "Obsidian Dark"} theme`}
      title={theme === "dark" ? "Obsidian Dark · switch to Porcelain Light" : "Porcelain Light · switch to Obsidian Dark"}
      className="inline-flex size-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink2 transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
