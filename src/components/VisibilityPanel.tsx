"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Brand } from "@/lib/types";
import { cn } from "@/lib/utils";

const ENGINES = ["ChatGPT", "Gemini", "Perplexity", "Claude", "Google AI Overviews", "Google AI Mode"];
const TONE = {
  "Missing from answer": "bg-red-50 text-red-700",
  "Named last": "bg-amber-50 text-amber-800",
  "Outdated price": "bg-orange-50 text-orange-800",
} as const;

export function VisibilityPanel({ brand }: { brand: Brand }) {
  const [open, setOpen] = useState(true);
  const v = brand.visibility;
  return (
    <section className="mb-3 rounded-xl border border-hairline bg-surface">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 text-left"
      >
        <span className="text-[13px] font-semibold tracking-tight">Branly AI Visibility Snapshot — The Sites AI Trusts</span>
        <span className="text-[11px] text-ink2">Branly AI · Be seen. Be chosen.</span>
        <ChevronDown className={cn("ml-auto size-4 shrink-0 text-ink2 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-hairline px-4 pb-4 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {ENGINES.map((e) => (
              <span key={e} className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[10px] font-medium text-ink2">{e}</span>
            ))}
          </div>
          {v ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-medium uppercase tracking-wide text-ink2">Buyer question tracked</p>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", TONE[v.diagnosis])}>{v.diagnosis}</span>
              </div>
              <p className="-mt-1.5 text-sm font-medium">“{v.question}”</p>
              <div className="grid gap-4 md:grid-cols-[auto_1fr]">
                <dl className="flex gap-5">
                  {[
                    ["Visibility", `${v.visibilityPct}%`, `Leader ${v.leader} ${v.leaderPct}%`],
                    ["Avg rank", `#${v.avgRank}`, "when named"],
                    ["Sentiment", `${v.sentiment}/100`, "in answers"],
                  ].map(([k, n, sub]) => (
                    <div key={k}>
                      <dt className="text-[11px] text-ink2">{k}</dt>
                      <dd className="text-[22px] font-semibold leading-tight tabular-nums">{n}</dd>
                      <dd className="text-[10px] text-ink2">{sub}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="space-y-1.5" aria-label="Share of voice">
                  {v.shares.map((s) => {
                    const me = s.name === brand.name;
                    return (
                      <li key={s.name} className="flex items-center gap-2 text-[11px]">
                        <span className={cn("w-24 shrink-0 truncate", me && "font-semibold")}>{s.name}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/[0.05]">
                          <span className={cn("block h-full rounded-full", me ? "bg-brand" : "bg-slate-400")} style={{ width: `${s.pct}%` }} />
                        </span>
                        <span className="w-10 shrink-0 text-right tabular-nums text-ink2">{s.pct}%</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <p className="text-[11px] text-ink2">
                Illustrative demo figures, not live Branly measurements. Below are the exact third-party publications AI engines cite when answering this buyer question — ranked by outreach readiness.
              </p>
            </>
          ) : (
            <p className="text-xs text-ink2">No tracked buyer question for this brand yet. Below are the third-party publications to pitch once Branly tracking is connected.</p>
          )}
        </div>
      )}
    </section>
  );
}
