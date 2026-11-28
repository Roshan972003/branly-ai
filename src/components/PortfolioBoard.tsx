"use client";

import type { Brand, Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";

/** Every brand side by side, so the team sees where the biggest gap is. Click a row to switch to that brand. */
export function PortfolioBoard({ brands, pubs, activeId, onPick }: { brands: Brand[]; pubs: Publication[]; activeId: string; onPick: (id: string) => void }) {
  const rows = brands.map((b) => {
    const mine = pubs.filter((p) => p.brandId === b.id);
    const gap = mine.filter((p) => !p.brandMentioned && p.outreachStatus !== "Listed");
    const sent = mine.filter((p) => !["Ready to Pitch", "Listed"].includes(p.outreachStatus) && !p.brandMentioned).length;
    const listed = mine.filter((p) => p.brandMentioned || p.outreachStatus === "Listed").length;
    const ready = gap.filter((p) => p.outreachStatus === "Ready to Pitch" && p.contacts.some((c) => c.email)).length;
    const avg = gap.length ? Math.round(gap.reduce((a, p) => a + impactScore(p), 0) / gap.length) : 0;
    return { b, total: mine.length, todo: gap.length - sent, sent, listed, ready, avg };
  }).sort((a, z) => z.todo * z.avg - a.todo * a.avg);
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section aria-label="All brands" className="rounded-2xl border border-hairline bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">All brands, biggest gap first</h2>
        <p className="text-[11px] text-ink2"><i className="mr-1 inline-block size-2 rounded-sm bg-red-400" />to pitch <i className="mx-1 ml-2 inline-block size-2 rounded-sm bg-amber-400" />in progress <i className="mx-1 ml-2 inline-block size-2 rounded-sm bg-emerald-500" />listed</p>
      </div>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.b.id}>
            <button onClick={() => onPick(r.b.id)} aria-current={r.b.id === activeId} className={`grid w-full grid-cols-[90px_1fr] items-center gap-x-3 gap-y-0.5 sm:grid-cols-[110px_1fr_auto] rounded-lg px-2 py-1.5 text-left hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none ${r.b.id === activeId ? "bg-tint" : ""}`}>
              <span className="truncate text-[13px] font-medium">{r.b.name}</span>
              <span className="flex h-3 overflow-hidden rounded-full bg-black/[0.06]" style={{ width: `${(r.total / max) * 100}%`, minWidth: 24 }} title={`${r.todo} to pitch, ${r.sent} in progress, ${r.listed} listed`}>
                {r.todo > 0 && <i className="bg-red-400" style={{ flex: r.todo }} />}
                {r.sent > 0 && <i className="bg-amber-400" style={{ flex: r.sent }} />}
                {r.listed > 0 && <i className="bg-emerald-500" style={{ flex: r.listed }} />}
              </span>
              <span className="col-span-2 text-[11px] text-ink2 sm:col-span-1 sm:whitespace-nowrap"><b className="text-ink">{r.todo}</b> to pitch · {r.ready} with email · avg priority {r.avg}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
