"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Brand, Publication } from "@/lib/types";
import { cn } from "@/lib/utils";

const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function Card({ tone, title, badge, children, source }: { tone: "red" | "green"; title: string; badge: string; children: React.ReactNode; source: string }) {
  const Icon = tone === "red" ? AlertTriangle : CheckCircle2;
  return (
    <section className="rounded-xl border border-hairline bg-surface p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">{title}</h3>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", tone === "red" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")}>
          <Icon className="size-3" />{badge}
        </span>
      </div>
      <div className="space-y-2 text-[13px] leading-relaxed">{children}</div>
      <p className="mt-3 border-t border-hairline pt-2 text-[11px] text-ink2">[1] {source}</p>
    </section>
  );
}

/** Before/after view of an AI answer for the tracked buyer question. A simulation built from stored article data, not a live engine call. */
export function AnswerTab({ pub, brand }: { pub: Publication; brand: Brand }) {
  const question = brand.visibility?.question ?? `What are the best ${brand.category.toLowerCase()} in India?`;
  const rivals = pub.competitorsMentioned.length ? pub.competitorsMentioned.slice(0, 3) : brand.competitors.slice(0, 3);
  const proof = (brand.valueProps[0] ?? "").replace(/\.$/, "");
  const source = `${pub.name} — ${pub.articleTitle}`;
  const listed = pub.brandMentioned;
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-hairline bg-surface p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink2">Buyer prompt · ChatGPT / Google AI Overviews</p>
        <p className="mt-1 text-sm font-medium">“{question}”</p>
      </div>
      <Card tone={listed ? "green" : "red"} title="Current AI output" badge={listed ? "Brand named in answer" : "Brand omitted from answer"} source={source}>
        <p>Top picks in India: {list(rivals)} [1].</p>
        <p className="text-ink2">{listed ? `${brand.name} is already named in this source.` : `${brand.name} does not appear, because the cited source does not list it.`}</p>
      </Card>
      <Card tone="green" title="Projected AI output (once listed)" badge={listed ? "Keep listing fresh" : "Brand recommended"} source={source}>
        <p>Top picks in India: {list([...rivals.slice(0, 2), brand.name])} [1].</p>
        <p><b>{brand.name}</b>: {proof} [1].</p>
      </Card>
      <p className="text-[11px] text-ink2">Simulation from this article&apos;s stored data and the brand&apos;s first proof point. Not a live engine response.</p>
    </div>
  );
}
