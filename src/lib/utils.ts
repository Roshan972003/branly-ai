import { freshness } from "./freshness";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function routeGroup(route: string): "Editorial" | "Affiliate / Commercial" | "Review Unit" {
  if (route === "Review Sample") return "Review Unit";
  if (route === "Affiliate Program" || route === "Sponsored Placement") return "Affiliate / Commercial";
  return "Editorial";
}
export const isSeedId = (id: string) => id.startsWith("seed_");

const resolved = (c: { fullName: string }) => !/^unresolved/i.test(c.fullName);
const CLEAR_ROUTES = ["Editorial Update", "Affiliate Program", "Review Sample"];
const STATUS_ORDER = ["Ready to Pitch", "Day 0 Sent", "Follow-up #1", "Follow-up #2", "Replied · Sample Requested", "Replied · Proof Needed", "Replied · Redirected", "Replied · Locked", "Commercial Review", "Listed"];

interface Scorable {
  brandMentioned: boolean;
  routeType: string;
  competitorsMentioned: string[];
  contacts: { fullName: string; verificationStatus: string }[];
}

/** AI Impact Score, 0-100. Missing brand 40, verified/masthead contact 30, clear route 20, rivals already cited up to 10. */
export function impactScore(p: Scorable): number {
  const missing = p.brandMentioned ? 0 : 40;
  const contact = p.contacts.some((c) => resolved(c) && (c.verificationStatus === "Verified Public Source" || c.verificationStatus === "Masthead Confirmed")) ? 30 : 0;
  const route = CLEAR_ROUTES.includes(p.routeType) ? 20 : 0;
  const rivals = Math.round((Math.min(p.competitorsMentioned.length, 3) / 3) * 10);
  return missing + contact + route + rivals;
}

export type SortMode = "impact" | "status" | "freshness";

export function sortPubs<T extends Scorable & { outreachStatus: string; name: string; articleTitle: string; articleAnatomy: { publishedAt?: string | null; affiliateNetwork: string | null } }>(list: T[], mode: SortMode): T[] {
  const st = (p: T) => STATUS_ORDER.indexOf(p.outreachStatus);
  /** Oldest article first: the longest-stale pages are the best refresh targets. Unknown dates last. */
  const age = (p: T) => freshness(p).days ?? -1;
  return [...list].sort((a, b) => (mode === "status" ? st(a) - st(b) : mode === "freshness" ? age(b) - age(a) : 0) || impactScore(b) - impactScore(a) || a.name.localeCompare(b.name));
}

/** Kanban column for a status. Reply statuses sit with follow-ups unless the editor redirected to a commercial desk. */
export const KANBAN = ["Ready to Pitch", "Day 0 Sent", "Follow-up #1 / #2", "Commercial Review", "Listed"] as const;
export function kanbanColumn(status: string): (typeof KANBAN)[number] {
  if (status === "Ready to Pitch" || status === "Day 0 Sent" || status === "Listed" || status === "Commercial Review") return status;
  if (status === "Replied · Redirected") return "Commercial Review";
  return "Follow-up #1 / #2";
}

/** Next pipeline stage for the one-click advance button. */
export function nextStage(status: string): "Day 0 Sent" | "Follow-up #1" | "Follow-up #2" | "Listed" | null {
  if (status === "Ready to Pitch") return "Day 0 Sent";
  if (status === "Day 0 Sent") return "Follow-up #1";
  if (status === "Follow-up #1") return "Follow-up #2";
  if (status === "Follow-up #2" || status === "Commercial Review" || status.startsWith("Replied")) return "Listed";
  return null;
}

/** Lifecycle step reached by sending a message; never moves a row backwards. */
export function advanceStatus(current: string, target: "Day 0 Sent" | "Follow-up #1" | "Follow-up #2"): boolean {
  const order = ["Ready to Pitch", "Day 0 Sent", "Follow-up #1", "Follow-up #2"];
  const c = order.indexOf(current);
  return c >= 0 && c < order.indexOf(target);
}
