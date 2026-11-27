"use client";

import { CheckCircle2, ExternalLink } from "lucide-react";
import type { Publication } from "@/lib/types";
import { wordCount } from "@/lib/utils";
import { freshness } from "@/lib/freshness";
import { Badge } from "../ui";

function Tile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-hairline bg-surface p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink2">{label}</div>
      <div className="mt-1 text-[13px] font-semibold leading-snug">{value}</div>
    </div>
  );
}

export function AnatomyTab({ pub, blurb }: { pub: Publication; blurb: string }) {
  const a = pub.articleAnatomy;
  const words = wordCount(blurb);
  const bullets = /bullet/i.test(a.formatStyle);
  const diff = words - a.wordCountAvg;
  const fits = bullets || Math.abs(diff) <= 8;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Target word count" value={<span className="text-xl tabular-nums">{a.wordCountAvg}</span>} />
        <Tile label="Affiliate network" value={a.affiliateNetwork ?? "None detected"} />
        <div className="col-span-2"><Tile label="Freshness & update hook" value={<>{freshness(pub).label}<span className="mt-0.5 block text-[11px] font-normal text-ink2">{a.publishedAt ? `Published or updated ${a.publishedAt}. ` : ""}AI engines favour pages refreshed within 90 days.</span></>} /></div>
        {a.scrapeMethod && a.scrapeMethod !== "Jina" && (
          <div className="col-span-2">
            <Tile label="Page source" value={a.scrapeMethod} />
          </div>
        )}
        <div className="col-span-2">
          <Tile label="Format style" value={a.formatStyle} />
        </div>
      </div>

      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Required specs / fields</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {a.keyFields.length ? a.keyFields.map((f) => <Badge key={f} tone="indigo">{f}</Badge>) : <span className="text-xs text-ink2">Not yet analysed.</span>}
        </div>
      </section>

      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Listing criteria</h3>
        <ul className="mt-2 space-y-1.5">
          {pub.listingCriteria.map((c) => (
            <li key={c} className="flex items-center gap-2 text-[13px]">
              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Currently listed</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {pub.competitorsMentioned.map((c) => <Badge key={c}>{c}</Badge>)}
          {pub.brandMentioned && <Badge tone="emerald">Your brand</Badge>}
          {!pub.competitorsMentioned.length && !pub.brandMentioned && <span className="text-xs text-ink2">None recorded yet.</span>}
        </div>
      </section>

      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Your blurb vs. article shape</h3>
        <p className="mt-1.5 text-[13px] tabular-nums">
          <span className="font-semibold">{words}</span> words <span className="text-ink2">· target {a.wordCountAvg}</span>{" "}
          <Badge tone={fits ? "emerald" : "amber"}>{bullets ? "Bullet format" : fits ? "On target" : diff > 0 ? `${diff} over` : `${-diff} under`}</Badge>
        </p>
      </section>

      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Source evidence</h3>
        <blockquote className="mt-2 border-l-2 border-hairline pl-3 text-[12px] italic leading-relaxed text-ink2">“{a.evidenceSnippet}”</blockquote>
        <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11px] text-brand hover:underline">
          <span className="truncate">{a.sourceUrl}</span>
          <ExternalLink className="size-3 shrink-0" />
        </a>
      </section>
    </div>
  );
}
