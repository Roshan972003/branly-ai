"use client";

import type { Brand, PersonaMode, Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";
import { ENGINES } from "@/lib/tactics";
import { CitationConstellation } from "./CitationConstellation";
import { KpiStrip } from "./KpiStrip";
import { MarketContext } from "./MarketContext";
import { PipelineFunnel } from "./PipelineFunnel";

/** Cinema-grade read-only view for the boardroom. No editing controls, filters or rail. */
export function PresentView({ brand, pubs, persona }: { brand: Brand; pubs: Publication[]; persona: PersonaMode }) {
  const v = brand.visibility;
  const top = pubs.filter((p) => !p.brandMentioned).sort((a, b) => impactScore(b) - impactScore(a)).slice(0, 3);
  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-6 pb-24 pt-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink2">Branly AI · Be seen. Be chosen.</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-tight">{brand.name}</h1>
        <p className="mt-1 text-[15px] text-ink2">{brand.category}</p>
      </header>
      <MarketContext />
      {v && (
        <section className="rounded-2xl border border-hairline bg-surface p-5" aria-label="Branly AI visibility snapshot">
          <div className="flex flex-wrap items-center gap-1.5">{ENGINES.map((e) => <span key={e} className="rounded-full bg-tint px-2.5 py-1 text-[11px] font-medium text-ink2">{e}</span>)}</div>
          <p className="mt-4 text-xl font-medium">“{v.question}”</p>
          <p className="mt-1 text-[13px] text-amber-700">{v.diagnosis}</p>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            {[["Visibility", `${v.visibilityPct}%`, `Leader ${v.leader} ${v.leaderPct}%`], ["Avg rank", `#${v.avgRank}`, "when named"], ["Sentiment", `${v.sentiment}/100`, "in answers"]].map(([k, n, s]) => (
              <div key={k} className="rounded-xl bg-tint p-4"><dt className="text-[12px] text-ink2">{k}</dt><dd className="num text-4xl font-semibold tabular-nums">{n}</dd><dd className="text-[12px] text-ink2">{s}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-[10px] text-ink2">Illustrative demo figures, not live Branly measurements.</p>
        </section>
      )}
      <section aria-label="AI citation constellation" className="rounded-2xl border border-hairline bg-surface p-4">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink2">AI citation constellation</h2>
        <CitationConstellation brand={brand} pubs={pubs} onOpen={() => {}} />
      </section>
      {v?.live && (
        <p className="rounded-xl border border-hairline bg-surface px-4 py-3 text-[14px]">
          <b>Live AI check:</b> {v.live.mentioned ? `${brand.name} was named #${v.live.position} of ${v.live.brandsNamed.length}.` : `${brand.name} was not named.`} <span className="text-ink2">{v.live.engine}, {new Date(v.live.checkedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}.</span>
        </p>
      )}
      <KpiStrip brand={brand} pubs={pubs} persona={persona} />
      <PipelineFunnel pubs={pubs} />
      <section aria-label="Top priority opportunities" className="rounded-2xl border border-hairline bg-surface p-5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Top priority opportunities</h2>
        {top.length ? (
          <ol className="mt-3 grid gap-3 md:grid-cols-3">
            {top.map((p, i) => (
              <li key={p.id} className="rounded-xl bg-tint p-4">
                <div className="flex items-baseline justify-between"><span className="num text-2xl font-semibold tabular-nums text-brand">#{i + 1}</span><span className="num text-[12px] tabular-nums text-ink2">Impact {impactScore(p)}</span></div>
                <p className="mt-1 text-[15px] font-semibold">{p.name} <span className="text-[11px] font-normal text-ink2">{p.region}</span></p>
                <p className="mt-0.5 line-clamp-2 text-[12px] text-ink2">{p.articleTitle}</p>
                <p className="mt-2 text-[12px]">{p.routeType} · {p.competitorsMentioned.slice(0, 3).join(", ") || "no rivals recorded"}</p>
              </li>
            ))}
          </ol>
        ) : <p className="mt-2 text-sm text-ink2">{brand.name} is listed in every cited article.</p>}
      </section>
    </div>
  );
}
