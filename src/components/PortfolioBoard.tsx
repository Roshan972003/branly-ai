"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Brand, Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";

/** A collapsed comparison of every brand. The brand switcher at the top stays the one way to choose a brand; this only compares. */
export function PortfolioBoard({ brands, pubs, activeId, onPick }: { brands: Brand[]; pubs: Publication[]; activeId: string; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("branly-portfolio-open", on);
    return () => window.removeEventListener("branly-portfolio-open", on);
  }, []);
  const rows = brands.map((b) => {
    const mine = pubs.filter((p) => p.brandId === b.id);
    const gap = mine.filter((p) => !p.brandMentioned && p.outreachStatus !== "Listed");
    const sent = gap.filter((p) => p.outreachStatus !== "Ready to Pitch").length;
    const listed = mine.length - gap.length;
    const emails = gap.filter((p) => p.contacts.some((c) => c.email)).length;
    const avg = gap.length ? Math.round(gap.reduce((a, p) => a + impactScore(p), 0) / gap.length) : 0;
    return { b, total: mine.length, todo: gap.length - sent, sent, listed, emails, avg };
  }).sort((a, z) => z.todo * z.avg - a.todo * a.avg);
  const top = rows[0];
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section aria-label="All brands" className="rounded-2xl border border-hairline bg-surface">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink2">Compare all {brands.length} brands</span>
          {top && <span className="mt-0.5 block text-[13px]">Biggest gap right now: <b>{top.b.name}</b>, {top.todo} articles still to pitch.</span>}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-ink2 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-hairline px-4 pb-4 pt-3">
          <p className="mb-3 text-[12px] text-ink2">Each bar shows one brand&apos;s articles: <i className="mx-0.5 inline-block size-2 rounded-sm bg-red-400" />still to pitch, <i className="mx-0.5 inline-block size-2 rounded-sm bg-amber-400" />in progress, <i className="mx-0.5 inline-block size-2 rounded-sm bg-emerald-500" />listed. Click a row to open that brand.</p>
          <ul className="space-y-1">
            {rows.map((r) => (
              <li key={r.b.id}>
                <button onClick={() => onPick(r.b.id)} aria-current={r.b.id === activeId ? "true" : undefined} className={`grid w-full grid-cols-[96px_1fr] items-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-1.5 text-left hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none sm:grid-cols-[110px_minmax(0,1fr)_230px] ${r.b.id === activeId ? "bg-tint ring-1 ring-brand/40" : ""}`}>
                  <span className="truncate text-[13px] font-medium">{r.b.name}{r.b.id === activeId && <span className="ml-1.5 rounded bg-brand/15 px-1 py-0.5 align-middle text-[9px] font-semibold uppercase text-brand">Viewing</span>}</span>
                  <span className="flex h-2.5 overflow-hidden rounded-full bg-black/[0.06]" style={{ width: `${Math.max(12, (r.total / max) * 100)}%` }} title={`${r.todo} to pitch, ${r.sent} in progress, ${r.listed} listed`}>
                    {r.todo > 0 && <i className="bg-red-400" style={{ flex: r.todo }} />}
                    {r.sent > 0 && <i className="bg-amber-400" style={{ flex: r.sent }} />}
                    {r.listed > 0 && <i className="bg-emerald-500" style={{ flex: r.listed }} />}
                  </span>
                  <span className="col-span-2 text-[11px] text-ink2 sm:col-span-1"><b className="text-ink">{r.todo}</b> to pitch · {r.emails} with email · priority {r.avg}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
