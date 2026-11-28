"use client";

import { ExternalLink } from "lucide-react";
import type { Brand, Publication } from "@/lib/types";
import { isSeedId } from "@/lib/utils";
import { Badge, VERIFY_TONE } from "./ui";
import { ReadinessPill } from "./MarketContext";

export function AuditView({ pubs, brand }: { pubs: Publication[]; brand: Brand }) {
  const contacts = pubs.flatMap((p) => p.contacts);
  const n = (s: string) => contacts.filter((c) => c.verificationStatus === s).length;
  const withEvidence = contacts.filter((c) => c.provenanceUrl && c.provenanceSnippet).length;
  const avg = contacts.length ? Math.round(contacts.reduce((a, c) => a + c.confidenceScore, 0) / contacts.length) : 0;
  const criteria = pubs.reduce((a, p) => a + p.listingCriteria.length, 0);
  const demo = pubs.some((p) => isSeedId(p.id));

  const stats: [string, string | number][] = [
    ["Contacts audited", contacts.length],
    ["Verified Public Source", n("Verified Public Source")],
    ["Masthead Confirmed", n("Masthead Confirmed")],
    ["Likely Address (Unverified)", n("Likely Address (Unverified)")],
    ["Needs Manual LinkedIn", n("Needs Manual LinkedIn")],
    ["With evidence + source URL", `${withEvidence}/${contacts.length}`],
    ["Avg. confidence", avg],
    ["Listing criteria tracked", criteria],
    ["Articles analysed", pubs.length],
  ];

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Zero-Hallucination Accuracy &amp; Provenance Ledger</h1>
      <p className="mt-0.5 text-[13px] text-ink2">{brand.name}: public-data-only contacts. Byline and author pages are Verified Public Source, editorial desks are Masthead Confirmed, and anything else stays LinkedIn-only. No email is guessed.</p>
      <div className="mb-4 mt-3"><ReadinessPill domain={brand.domain} /></div>
      {demo && (
        <p className="mb-3 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Demo rows are a snapshot captured from the live pipeline. Re-verify a contact on the source page before you email anyone.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-hairline p-2.5">
            <div className="text-lg font-semibold tabular-nums">{v}</div>
            <div className="text-[11px] text-ink2">{k}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {pubs.map((p) => (
          <section key={p.id}>
            <h3 className="flex items-center gap-2 text-[13px] font-semibold">
              {p.name} <Badge>{p.region}</Badge>
              <span className="text-[11px] font-normal text-ink2">{p.routeType}</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-ink2">
              Criteria confirmed: {p.listingCriteria.join(" · ")} ·{" "}
              <a href={p.articleAnatomy.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-brand hover:underline">
                article source <ExternalLink className="size-2.5" />
              </a>
            </p>
            <ul className="mt-1.5 divide-y divide-hairline rounded-lg border border-hairline">
              {p.contacts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[12px]">
                  <span className="w-40 shrink-0 truncate font-medium">{c.fullName.replace(/^Unresolved:\s*/i, "")}</span>
                  <Badge tone={VERIFY_TONE[c.verificationStatus]}>{c.verificationStatus}</Badge>
                  <span className="tabular-nums text-ink2">{c.confidenceScore}</span>
                  <a href={c.provenanceUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 max-w-full items-center gap-1 text-brand hover:underline">
                    <span className="truncate">{c.provenanceUrl}</span>
                    <ExternalLink className="size-3 shrink-0" />
                  </a>
                  <span className="basis-full truncate text-[11px] italic text-ink2" title={c.provenanceSnippet}>“{c.provenanceSnippet}”</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
