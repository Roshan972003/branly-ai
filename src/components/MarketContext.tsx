"use client";

import { useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import { cn } from "@/lib/utils";

const ANCHORS = [
  ["100M+", "weekly ChatGPT users in India"],
  ["58%", "of shoppers ask AI before buying"],
  ["67%", "citation boost for articles updated in <90 days"],
  ["44.2%", "of ChatGPT citations come from the top 30% of a page"],
];

export function MarketContext({ className }: { className?: string }) {
  return (
    <section aria-label="Market context benchmarks" className={cn("rounded-2xl border border-hairline bg-surface p-4", className)}>
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Market context · Branly alignment</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ANCHORS.map(([n, t]) => (
          <div key={n} className="rounded-xl bg-tint p-3">
            <dt className="num text-xl font-semibold tabular-nums text-cyan-500">{n}</dt>
            <dd className="mt-0.5 text-[12px] leading-snug text-ink2">{t}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[10px] text-ink2">Industry anchors as supplied by the Branly team. Verify sources before external use.</p>
    </section>
  );
}

type Ready = { llmsTxt: boolean; jsonLd: "product" | "other" | "none" | "unknown" } | null;

/** Live check of the brand site for llms.txt and JSON-LD, shown as a status pill. */
export function ReadinessPill({ domain }: { domain: string }) {
  const [res, setRes] = useState<{ domain: string; ready: Ready } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/brands/readiness?domain=${encodeURIComponent(domain)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setRes({ domain, ready: j }))
      .catch(() => live && setRes({ domain, ready: null }));
    return () => { live = false; };
  }, [domain]);
  const ready = res?.domain === domain ? res.ready : null;
  const loading = res?.domain !== domain;
  const ld = ready?.jsonLd === "product" ? "Product JSON-LD Ready" : ready?.jsonLd === "other" ? "JSON-LD found, no Product schema" : ready?.jsonLd === "none" ? "Product JSON-LD Recommended" : "JSON-LD unchecked";
  const ok1 = ready?.jsonLd === "product";
  const ok2 = !!ready?.llmsTxt;
  const dot = (ok: boolean) => <span className={cn("size-1.5 rounded-full", ok ? "bg-emerald-500" : "bg-amber-500")} />;
  return (
    <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-hairline bg-surface px-3 py-1 text-[11px] font-medium" title="Checked live against the brand's homepage and /llms.txt. Link to structured product pages to maximise citation accuracy.">
      <span className="inline-flex items-center gap-1.5 text-ink2"><Cpu className="size-3" />AI Crawler &amp; Schema Readiness</span>
      {loading ? <span className="text-ink2">Checking…</span> : (
        <>
          <span className="inline-flex items-center gap-1.5">{dot(ok1)}{ld}</span>
          <span className="inline-flex items-center gap-1.5">{dot(ok2)}{ok2 ? "llms.txt Found" : "llms.txt Recommended"}</span>
        </>
      )}
    </div>
  );
}
