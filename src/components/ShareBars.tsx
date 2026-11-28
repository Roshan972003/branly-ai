"use client";

import type { Brand } from "@/lib/types";
import { cn } from "@/lib/utils";

/** You vs rivals: how often each brand is named when shoppers ask. Illustrative baseline figures. */
export function ShareBars({ brand }: { brand: Brand }) {
  const v = brand.visibility;
  if (!v) return null;
  const rows = [...v.shares].sort((a, b) => b.pct - a.pct);
  return (
    <section className="rounded-2xl border border-hairline bg-surface p-4" aria-label="You versus rivals">
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">You vs. your rivals</h2>
      <p className="mt-1 text-[13px]">“{v.question}”</p>
      <ul className="mt-3 space-y-2">
        {rows.map((r) => {
          const me = r.name === brand.name;
          return (
            <li key={r.name} className="flex items-center gap-2 text-[12px]">
              <span className={cn("w-28 shrink-0 truncate", me && "font-semibold text-brand")}>{r.name}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-tint"><span className={cn("block h-full rounded-full", me ? "bg-emerald-500" : "bg-slate-400")} style={{ width: `${r.pct}%` }} /></span>
              <span className="num w-10 shrink-0 text-right tabular-nums text-ink2">{r.pct}%</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[10px] text-ink2">Share of shopper questions where each brand is named. Illustrative baseline, not a live measurement. Use “Ask AI right now” for a real one.</p>
    </section>
  );
}
