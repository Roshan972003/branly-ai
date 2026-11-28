"use client";

import { useState } from "react";
import type { Brand, Publication } from "@/lib/types";
import { lift, matrixRows, rootCauses } from "@/lib/insights";
import { cn } from "@/lib/utils";
import { CitationConstellation } from "./CitationConstellation";
import { MarketContext, ReadinessPill } from "./MarketContext";
import { LiveCheckCard } from "./LiveCheckCard";
import { PipelineFunnel } from "./PipelineFunnel";
import { OpportunityMap } from "./OpportunityMap";

const ENGINES = ["ChatGPT", "Gemini", "Perplexity", "Claude", "Google AI Overviews", "Google AI Mode", "Microsoft Copilot"];
const DIAG_TONE = { "Missing from answer": "bg-red-50 text-red-700", "Named last": "bg-amber-50 text-amber-800", "Outdated price": "bg-orange-50 text-orange-800" } as const;

const Card = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-2xl border border-hairline bg-surface p-4", className)}>
    <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink2">{title}</h2>
    {children}
  </section>
);

export function InsightsView({ brand, pubs, onOpen, onRefresh }: { brand: Brand; pubs: Publication[]; onOpen: (id: string) => void; onRefresh: () => Promise<void> }) {
  const v = brand.visibility;
  const missing = pubs.filter((p) => !p.brandMentioned).length;
  const [converted, setConverted] = useState<number | null>(null);
  const n = Math.min(converted ?? missing, missing);
  const out = lift(brand, pubs, n);
  const rows = matrixRows(brand, pubs);
  const causes = rootCauses(pubs);
  const top = Math.max(1, ...causes.map((c) => c.pubs.length));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">How AI sees {brand.name}</h1>
        <p className="mt-0.5 text-[13px] text-ink2">What AI assistants say when shoppers ask for your kind of product.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ENGINES.map((e) => <span key={e} className="rounded-full bg-tint px-2.5 py-1 text-[11px] font-medium text-ink2">{e}</span>)}
        </div>
      </div>

      <div><ReadinessPill domain={brand.domain} /></div>
      <MarketContext />
      <LiveCheckCard brand={brand} onRefresh={onRefresh} />
      <PipelineFunnel pubs={pubs} />
      <Card title="Opportunity map: where to start">
        <OpportunityMap pubs={pubs} onOpen={onOpen} />
      </Card>
      <Card title="The articles AI trusts">
        <CitationConstellation brand={brand} pubs={pubs} onOpen={onOpen} />
      </Card>

      {!v ? (
        <Card title="Tracking">
          <p className="text-sm text-ink2">No tracked buyer question for {brand.name} yet. Ingest cited URLs to see root causes; visibility metrics appear once Branly tracking is connected.</p>
        </Card>
      ) : (
        <>
          <Card title="The question shoppers ask">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[15px] font-medium">“{v.question}”</p>
              <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", DIAG_TONE[v.diagnosis])}>{v.diagnosis}</span>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {[["Visibility", `${v.visibilityPct}%`, `Leader ${v.leader} ${v.leaderPct}%`], ["Avg rank", `#${v.avgRank}`, "when named"], ["Sentiment", `${v.sentiment}/100`, "in answers"]].map(([k, val, sub]) => (
                <div key={k} className="rounded-xl bg-tint p-3">
                  <dt className="text-[11px] text-ink2">{k}</dt>
                  <dd className="text-2xl font-semibold tabular-nums num">{val}</dd>
                  <dd className="text-[11px] text-ink2">{sub}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Competitor share-of-voice & citation matrix">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="text-[11px] text-ink2">
                    <th scope="col" className="pb-2 font-medium">Brand</th>
                    <th scope="col" className="pb-2 font-medium">AI visibility</th>
                    <th scope="col" className="pb-2 text-right font-medium">Avg rank</th>
                    <th scope="col" className="pb-2 text-right font-medium">Sentiment</th>
                    <th scope="col" className="pb-2 text-right font-medium">Citation share</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name} className="border-t border-hairline">
                      <th scope="row" className={cn("py-2 pr-3 text-left font-medium", r.me && "text-brand")}>{r.name}{r.me && <span className="ml-1.5 text-[10px] font-normal text-ink2">you</span>}</th>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-40 overflow-hidden rounded-full bg-tint" role="img" aria-label={`${r.name} visibility ${r.visibility}%`}>
                            <div className={cn("h-full rounded-full", r.me ? "bg-emerald-500" : "bg-slate-400")} style={{ width: `${r.visibility}%` }} />
                          </div>
                          <span className="w-12 text-xs tabular-nums num text-ink2">{r.visibility}%</span>
                        </div>
                      </td>
                      <td className="py-2 text-right tabular-nums num">{r.rank ? `#${r.rank}` : "—"}</td>
                      <td className="py-2 text-right tabular-nums num">{r.sentiment ?? "—"}</td>
                      <td className="py-2 text-right tabular-nums num">{r.citation}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-ink2">Visibility, rank and sentiment are illustrative demo figures. Citation share is computed from the {pubs.length} stored articles: the share of them that name each brand.</p>
          </Card>

          <Card title="Estimated citation lift & traffic calculator">
            <label className="block text-[13px]">
              If <b className="tabular-nums num">{n}</b> of the {missing} missing articles add {brand.name}:
              <input type="range" min={0} max={Math.max(missing, 1)} value={n} onChange={(e) => setConverted(+e.target.value)} disabled={!missing} aria-label="Articles converted" className="mt-2 w-full accent-indigo-500" />
            </label>
            <dl className="mt-3 grid grid-cols-3 gap-3">
              {[["Category share", `+${out.pts} pts`], ["AI mentions / month", `+${out.mentions.toLocaleString("en-IN")}`], ["High-intent clicks / month", `+${out.clicks.toLocaleString("en-IN")}`]].map(([k, val]) => (
                <div key={k} className="rounded-xl bg-emerald-50/70 p-3">
                  <dt className="text-[11px] text-ink2">{k}</dt>
                  <dd className="text-xl font-semibold tabular-nums num text-emerald-700">{val}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[11px] text-ink2">Estimate. Cited brands earn about 2× the CTR in AI answers (base {((v.baseCtr ?? 0.015) * 100).toFixed(1)}%, {(v.monthlyAnswers ?? 0).toLocaleString("en-IN")} monthly answers). Inputs are demo values.</p>
          </Card>
        </>
      )}

      <Card title="Why you are missing">
        {causes.length === 0 ? (
          <p className="text-sm text-ink2">{missing ? "No article requirements recorded yet." : `${brand.name} is listed in every cited article.`}</p>
        ) : (
          <ul className="space-y-3">
            {causes.map((c) => (
              <li key={c.key}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-medium">{c.label}</span>
                  <span className="tabular-nums num text-ink2">{c.pubs.length} of {missing}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-amber-500" style={{ width: `${(c.pubs.length / top) * 100}%` }} /></div>
                <p className="mt-1 text-[11px] text-ink2">{c.pubs.join(" · ")}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-ink2">Read from what each missing article asks for (listing criteria, key fields, route, freshness). One article can have several causes.</p>
      </Card>
    </div>
  );
}
