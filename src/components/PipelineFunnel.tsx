"use client";

import type { Publication } from "@/lib/types";
import { funnel } from "@/lib/health";
import { impactScore } from "@/lib/utils";

/** Campaign funnel (cited → pitched → replied → listed) and the spread of Impact scores. */
export function PipelineFunnel({ pubs }: { pubs: Publication[] }) {
  const f = funnel(pubs, impactScore);
  const top = Math.max(f.stages[0].count, 1);
  const max = Math.max(...f.buckets.map((b) => b.count), 1);
  const COLORS = ["#06B6D4", "#8B5CF6", "#F59E0B", "#10B981"];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-2xl border border-hairline bg-surface p-4" aria-label="Campaign funnel">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink2">Campaign funnel</h2>
        <ul className="space-y-2.5">
          {f.stages.map((s, i) => {
            const prev = i ? f.stages[i - 1].count : s.count;
            return (
              <li key={s.label}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="font-medium">{s.label}</span>
                  <span className="num tabular-nums">{s.count}{i > 0 && prev > 0 && <span className="ml-2 text-[11px] text-ink2">{Math.round((s.count / prev) * 100)}% of previous</span>}</span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full" style={{ width: `${(s.count / top) * 100}%`, background: COLORS[i] }} /></div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="rounded-2xl border border-hairline bg-surface p-4" aria-label="Impact distribution">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink2">AI Impact distribution</h2>
        <div className="flex h-28 items-end gap-3">
          {f.buckets.map((b, i) => (
            <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
              <span className="num text-[12px] tabular-nums">{b.count}</span>
              <div className="w-full rounded-t-md" style={{ height: `${Math.max((b.count / max) * 80, b.count ? 6 : 2)}px`, background: COLORS[i], opacity: b.count ? 1 : 0.25 }} />
              <span className="text-[10px] text-ink2">{b.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink2">Articles scoring 80+ are the highest-value targets.</p>
      </section>
    </div>
  );
}
