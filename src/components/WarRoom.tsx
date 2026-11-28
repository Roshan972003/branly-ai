"use client";

import type { Brand, Publication } from "@/lib/types";
import { slots, takeoverSlot } from "@/lib/tactics";
import { teardown } from "@/lib/teardown";
import { cn } from "@/lib/utils";

const COLS = ["Best Overall", "Best Budget", "Best Indian D2C", "Editor's Choice"] as const;

/** Which rival holds which superlative slot in each cited article. Slots are inferred from the order competitors appear; confirm on the live page. */
export function WarRoom({ brand, pubs, onOpen }: { brand: Brand; pubs: Publication[]; onOpen: (id: string) => void }) {
  const tally = new Map<string, number>();
  pubs.forEach((p) => slots(p).forEach((s) => s.holder && tally.set(s.holder, (tally.get(s.holder) ?? 0) + 1)));
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Competitor War Room &amp; Slot Takeover Matrix</h1>
        <p className="mt-0.5 text-[13px] text-ink2">Who holds each superlative slot across {brand.name}&apos;s cited articles, and where {brand.name} can displace them.</p>
      </div>
      {top.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {top.map(([n, c]) => <span key={n} className="rounded-full bg-tint px-3 py-1 text-[12px]"><b>{n}</b> <span className="num tabular-nums text-ink2">holds {c} slot{c > 1 ? "s" : ""}</span></span>)}
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
        <table className="w-full min-w-[820px] text-left text-[13px]">
          <thead>
            <tr className="text-[11px] text-ink2">
              <th scope="col" className="px-4 py-3 font-medium">Publication</th>
              {COLS.map((c) => <th key={c} scope="col" className="px-3 py-3 font-medium">{c}</th>)}
              <th scope="col" className="px-3 py-3 font-medium">Displace</th>
              <th scope="col" className="px-3 py-3 font-medium">Missing proof</th>
            </tr>
          </thead>
          <tbody>
            {pubs.map((p) => {
              const s = slots(p);
              const t = takeoverSlot(p, brand);
              const gaps = teardown(p, brand).filter((r) => !r.matched).length;
              return (
                <tr key={p.id} className="border-t border-hairline">
                  <th scope="row" className="px-4 py-2.5 text-left font-medium">
                    <button onClick={() => onOpen(p.id)} className="text-left hover:text-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{p.name}</button>
                    <span className="ml-1.5 text-[10px] font-normal text-ink2">{p.region}</span>
                  </th>
                  {COLS.map((c) => {
                    const h = s.find((x) => x.slot === c)?.holder;
                    return <td key={c} className={cn("px-3 py-2.5", t.slot === c && h && "bg-amber-50")}>{h ?? <span className="text-ink2">—</span>}</td>;
                  })}
                  <td className="px-3 py-2.5 text-[12px]">{p.brandMentioned ? <span className="text-emerald-700">Listed</span> : <><b>{t.slot}</b>{t.holder ? <span className="text-ink2"> · {t.holder}</span> : ""}</>}</td>
                  <td className="num px-3 py-2.5 tabular-nums">{p.brandMentioned ? "—" : gaps}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-ink2">Slots are inferred from the order competitors appear in each article (not read from the page). &quot;Missing proof&quot; counts article attributes {brand.name}&apos;s proof points do not yet cover.</p>
    </div>
  );
}
