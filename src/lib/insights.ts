import type { Brand, Publication } from "./types";
import { freshness } from "./freshness";

const text = (p: Publication) => [...p.listingCriteria, ...p.articleAnatomy.keyFields].join(" ");

export interface Cause { key: string; label: string; pubs: string[] }

/** Why the brand is missing, read from what each cited article asks for. One article can have several causes. */
export function rootCauses(pubs: Publication[]): Cause[] {
  const missing = pubs.filter((p) => !p.brandMentioned);
  const rules: { key: string; label: string; test: (p: Publication) => boolean }[] = [
    { key: "price", label: "No ₹ / price point in our entry", test: (p) => /₹|price/i.test(text(p)) },
    { key: "bench", label: "Missing lab / spec benchmark", test: (p) => /lab|spec|weight|stack|drop|test|ISO|battery|ANC|latency|SPF|filter/i.test(text(p)) },
    { key: "aff", label: "No active affiliate link", test: (p) => !!p.articleAnatomy.affiliateNetwork || p.routeType === "Affiliate Program" },
    { key: "stale", label: "Stale >90d article", test: (p) => freshness(p).kind === "stale" },
    { key: "unit", label: "Review unit required", test: (p) => p.routeType === "Review Sample" },
    { key: "quote", label: "Expert quote / data required", test: (p) => p.routeType === "Expert Quote / Data" || /quote/i.test(text(p)) },
  ];
  return rules
    .map((r) => ({ key: r.key, label: r.label, pubs: missing.filter(r.test).map((p) => p.name) }))
    .filter((c) => c.pubs.length)
    .sort((a, b) => b.pubs.length - a.pubs.length);
}

/** Competitor-by-competitor rows. Citation share comes from the stored articles; rank and sentiment are the seeded visibility figures. */
export function matrixRows(brand: Brand, pubs: Publication[]) {
  const v = brand.visibility;
  if (!v) return [];
  const total = pubs.length || 1;
  const cite = (name: string) => Math.round(((name === brand.name ? pubs.filter((p) => p.brandMentioned).length : pubs.filter((p) => p.competitorsMentioned.includes(name)).length) / total) * 100);
  return [...v.shares]
    .sort((a, b) => b.pct - a.pct)
    .map((s) => ({ name: s.name, me: s.name === brand.name, visibility: s.pct, rank: s.rank ?? null, sentiment: s.sentiment ?? null, citation: cite(s.name) }));
}

/** Citation lift if `converted` of the missing articles add the brand. Demo inputs from the brand's visibility record. */
export function lift(brand: Brand, pubs: Publication[], converted: number) {
  const v = brand.visibility;
  if (!v || !pubs.length) return { pts: 0, mentions: 0, clicks: 0 };
  const gap = Math.max(v.leaderPct - v.visibilityPct, 0);
  const pts = Math.round(gap * (converted / pubs.length) * 0.7 * 10) / 10;
  const mentions = Math.round((v.monthlyAnswers ?? 0) * (pts / 100));
  return { pts, mentions, clicks: Math.round(mentions * (v.baseCtr ?? 0.015) * 2) };
}
