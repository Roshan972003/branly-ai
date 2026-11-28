import type { Brand, Publication, RouteType } from "./types";
import { impactScore } from "./utils";

/** Plain-English names for each way of getting into an article. */
export const ROUTE_LABEL: Record<RouteType, string> = {
  "Editorial Update": "Ask to be added",
  "Review Sample": "Send a free sample",
  "Expert Quote / Data": "Offer data or a quote",
  "Affiliate Program": "Join their affiliate program",
  "Sponsored Placement": "Paid placement",
};

/** Priority in words. The 0-100 score stays available on hover. */
export function priority(p: Parameters<typeof impactScore>[0]) {
  const score = impactScore(p);
  const label = score >= 80 ? "High" : score >= 55 ? "Medium" : "Low";
  return { score, label, tone: score >= 80 ? "text-emerald-600" : score >= 55 ? "text-amber-600" : "text-ink2" };
}

/** One sentence on why this article matters, from facts already stored. */
export function whyLine(p: Publication, brand: Brand): string {
  const rivals = p.competitorsMentioned.slice(0, 2).join(" and ");
  if (p.brandMentioned) return `${brand.name} is already listed here.`;
  const how = { "Editorial Update": "Editors add new picks at refresh time.", "Review Sample": "They list products they have tested.", "Expert Quote / Data": "They quote data and experts.", "Affiliate Program": "They earn commission, so affiliate offers work.", "Sponsored Placement": "Placement here is paid." }[p.routeType];
  return `${rivals ? `Lists ${rivals}, not ${brand.name}. ` : `Does not list ${brand.name}. `}${how}`;
}
