"use client";

import type { Brand } from "@/lib/types";
import { buildBlurb } from "@/lib/copy";
import { tableRow } from "@/lib/tactics";
import { CopyButton } from "./ui";

const GROUPS: { title: string; test: RegExp }[] = [
  { title: "Verified pricing", test: /₹|\$/ },
  { title: "Lab & certification proof", test: /ISO|lab|tested|Woolmark|BASF|DSM|dermatolog|patch/i },
  { title: "Product specs", test: /dB|\d+\s?h\b|mm|ANC|LDAC|IPX|SPF|PA\+|wool|knit|foam|sole/i },
  { title: "Ratings & reviews", test: /★|reviews|rated|verified/i },
  { title: "Affiliate & seeding terms", test: /affiliate|seeding|commission|review unit/i },
];

/** Everything the PR team may quote, one click to copy. Built only from the brand's stored proof points. */
export function PressKitView({ brand }: { brand: Brand }) {
  const blurb = buildBlurb(brand, { articleAnatomy: { wordCountAvg: 80, formatStyle: "prose", keyFields: [], affiliateNetwork: null, evidenceSnippet: "", sourceUrl: "" } });
  const row = tableRow(brand, { articleTitle: "", articleAnatomy: { wordCountAvg: 80, formatStyle: "", keyFields: [], affiliateNetwork: null, evidenceSnippet: "", sourceUrl: "" }, region: "IN", listingCriteria: [], routeType: "Editorial Update" } as never);
  const all = brand.valueProps.join("\n");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Brand Press Kit &amp; Proof Vault</h1>
          <p className="mt-0.5 text-[13px] text-ink2">Proof points for {brand.name}. {brand.id.startsWith("seed_") ? "Checked against live public sources on 28 November 2026, and wrong claims were corrected. Prices change, so confirm before you send." : "Researched by AI from public sources. Check prices and claims before you send."}</p>
        </div>
        <CopyButton text={all} label="Copy all proof points" />
      </div>
      {GROUPS.map((g) => {
        const items = brand.valueProps.filter((v) => g.test.test(v));
        return (
          <section key={g.title} className="rounded-2xl border border-hairline bg-surface p-4">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink2">{g.title}</h2>
            {items.length ? (
              <ul className="divide-y divide-hairline">
                {items.map((v) => (
                  <li key={v} className="flex items-start justify-between gap-3 py-2 text-[13px]"><span>{v}</span><CopyButton text={v} /></li>
                ))}
              </ul>
            ) : <p className="text-[12px] text-ink2">Nothing recorded yet. Add proof points in Edit Active Brand.</p>}
          </section>
        );
      })}
      <section className="rounded-2xl border border-hairline bg-surface p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Boilerplate</h2><CopyButton text={blurb} /></div>
        <p className="font-prose text-[13px] leading-relaxed">{blurb}</p>
      </section>
      <section className="rounded-2xl border border-hairline bg-surface p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Comparison table row</h2><CopyButton text={row.row} /></div>
        <pre className="overflow-x-auto font-mono text-[11px]">{`${row.header}\n${row.row}`}</pre>
      </section>
      <section className="rounded-2xl border border-hairline bg-surface p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Voice guide</h2><CopyButton text={brand.voiceGuide} /></div>
        <p className="text-[13px] text-ink2">{brand.voiceGuide}</p>
      </section>
    </div>
  );
}
