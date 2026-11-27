"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Brand, Publication } from "@/lib/types";
import { teardown } from "@/lib/teardown";

export function TeardownTab({ pub, brand }: { pub: Publication; brand: Brand }) {
  const rows = teardown(pub, brand);
  const rivals = pub.competitorsMentioned;
  return (
    <section className="rounded-xl border border-hairline bg-surface p-3">
      <h3 className="text-[13px] font-semibold">Why Competitors Are Cited Here</h3>
      <p className="mt-1 text-xs text-ink2">
        {rivals.length ? <>Cited in this article: <b className="text-ink">{rivals.join(", ")}</b>. </> : "No competitors recorded for this article yet. "}
        Entries carry the attributes below. Each is paired with the closest proof point {brand.name} has.
      </p>
      <ul className="mt-3 divide-y divide-hairline">
        {rows.map((r) => (
          <li key={r.attribute} className="grid grid-cols-[1fr_1.4fr] gap-3 py-2 text-[12px]">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-ink2">Competitors have</div>
              <div className="mt-0.5 font-medium">{r.attribute}</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-ink2">
                {r.matched ? <CheckCircle2 className="size-3 text-emerald-600" /> : <AlertTriangle className="size-3 text-amber-600" />}
                Our counter-proof
              </div>
              <div className={r.matched ? "mt-0.5" : "mt-0.5 text-amber-800"}>{r.counter}</div>
            </div>
          </li>
        ))}
        {!rows.length && <li className="py-2 text-xs text-ink2">No attributes recorded yet. Run live re-analysis on this URL.</li>}
      </ul>
    </section>
  );
}
