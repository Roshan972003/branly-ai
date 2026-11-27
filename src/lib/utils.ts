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

/** 0-100: how ready a publication is to pitch now. Listed articles score 0. Uses only stored contact evidence. */
export function readiness(p: { brandMentioned: boolean; contacts: { fullName: string; email: string | null; confidenceScore: number }[] }): number {
  if (p.brandMentioned) return 0;
  const ok = p.contacts.filter(resolved);
  if (!ok.length) return 5;
  const best = Math.max(...ok.map((c) => c.confidenceScore));
  const email = ok.some((c) => c.email) ? 15 : 0;
  return Math.min(100, Math.round(best * 0.75 + email + Math.min(ok.length, 3) * 3.3));
}

/** Ready-to-pitch rows first, then in-progress, then listed; highest readiness first within each group. */
export function byReadiness<T extends Parameters<typeof readiness>[0] & { outreachStatus: string }>(a: T, b: T): number {
  const group = (p: T) => (p.brandMentioned || p.outreachStatus === "Listed" ? 2 : p.outreachStatus === "Ready to Pitch" ? 0 : 1);
  return group(a) - group(b) || readiness(b) - readiness(a);
}
