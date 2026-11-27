"use client";

import type { Brand, Publication } from "@/lib/types";
import { extractability } from "@/lib/geo";
import { cn } from "@/lib/utils";

export function Extractability({ blurb, pub, brand }: { blurb: string; pub: Publication; brand: Brand }) {
  const { score, checks } = extractability(blurb, pub, brand);
  const tone = score >= 75 ? "text-emerald-700" : score >= 50 ? "text-amber-700" : "text-red-700";
  return (
    <div className="mt-2 rounded-lg border border-hairline bg-white/60 p-2.5" aria-live="polite">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wide text-ink2">LLM extractability</span>
        <span className={cn("text-lg font-semibold tabular-nums num", tone)}>{score}<span className="text-[11px] font-normal text-ink2">/100</span></span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
        <div className={cn("h-full rounded-full", score >= 75 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${score}%` }} />
      </div>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {checks.map((c) => (
          <li key={c.key} title={c.detail} className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", c.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
            {c.ok ? "✓" : "!"} {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
