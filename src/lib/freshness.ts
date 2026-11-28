import type { Brand } from "./types";

export type FreshKind = "stale" | "guide" | "affiliate" | "unknown";
export interface Freshness { kind: FreshKind; label: string; days: number | null }

type P = { articleTitle: string; articleAnatomy: { publishedAt?: string | null; affiliateNetwork: string | null } };
const DAY = 86_400_000;

/** Reflects the 90-day window AI engines favour. Uses the page's published date when known, else title and affiliate cues. */
export function freshness(p: P, today = new Date().toISOString().slice(0, 10)): Freshness {
  const now = Date.parse(today);
  const year = String(new Date(now).getUTCFullYear());
  const t = p.articleAnatomy.publishedAt ? Date.parse(p.articleAnatomy.publishedAt) : NaN;
  const days = Number.isNaN(t) ? null : Math.max(0, Math.floor((now - t) / DAY));
  if (days !== null && days > 90) return { kind: "stale", label: "Updated >90d ago · Refresh Hook", days };
  if (p.articleTitle.includes(year)) return { kind: "guide", label: `${year} Buyer Guide · Spec Update`, days };
  if (p.articleAnatomy.affiliateNetwork) return { kind: "affiliate", label: "Active Affiliate Listicle", days };
  if (days !== null) return { kind: "guide", label: `Updated ${days}d ago · Spec Update`, days };
  return { kind: "unknown", label: "Date unknown · Check freshness", days };
}

/** One editor-friendly paragraph that opens the pitch with a reason to refresh the page. */
export function freshnessHook(p: P, brand: Brand): string {
  const f = freshness(p);
  const proof = (brand.valueProps[0] ?? brand.name).replace(/\.$/, "");
  const lead = {
    stale: `Your guide was last updated ${f.days !== null ? `${f.days} days ago` : "over 90 days ago"}. AI assistants favour pages refreshed in the last 90 days. A spec refresh fixes that.`,
    guide: `Your guide is due a spec check. AI assistants favour pages refreshed in the last 90 days.`,
    affiliate: `Your listicle runs affiliate links, so it gets refreshed often. Adding ${brand.name} keeps it current.`,
    unknown: `AI assistants favour pages refreshed in the last 90 days. A listing update gives the guide a fresh edit date.`,
  }[f.kind];
  return `${lead} Current data point: ${proof}.`;
}

/** Inserts the hook after the greeting line. */
export function insertHook(body: string, hook: string): string {
  const i = body.indexOf("\n\n");
  return i < 0 ? `${hook}\n\n${body}` : `${body.slice(0, i)}\n\n${hook}${body.slice(i)}`;
}
