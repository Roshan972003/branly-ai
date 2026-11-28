import type { Publication } from "./types";
import { isSeedId } from "./utils";

export interface Weak { pub: Publication; reasons: string[] }

/** Live-ingested rows that were saved with template drafts or have no named contact. Seeded demo rows are never flagged. */
export function weakRows(pubs: Publication[]): Weak[] {
  return pubs
    .filter((p) => !isSeedId(p.id))
    .map((p) => {
      const reasons: string[] = [];
      if (/^not yet analysed/i.test(p.articleAnatomy.formatStyle)) reasons.push("template drafts");
      if (!p.contacts.some((c) => !/^unresolved/i.test(c.fullName))) reasons.push("no named contact");
      return { pub: p, reasons };
    })
    .filter((w) => w.reasons.length);
}

export interface Funnel { stages: { label: string; count: number }[]; buckets: { label: string; count: number }[] }

/** Pipeline funnel and Impact distribution for a brand's publications. */
export function funnel(pubs: Publication[], impact: (p: Publication) => number): Funnel {
  const pitched = pubs.filter((p) => p.outreachStatus !== "Ready to Pitch").length;
  const replied = pubs.filter((p) => p.outreachStatus.startsWith("Replied") || (p.replyThreads?.length ?? 0) > 0).length;
  const listed = pubs.filter((p) => p.brandMentioned || p.outreachStatus === "Listed").length;
  const b = [0, 0, 0, 0];
  for (const p of pubs) { const i = impact(p); b[i >= 80 ? 3 : i >= 60 ? 2 : i >= 40 ? 1 : 0]++; }
  return {
    stages: [{ label: "Cited articles", count: pubs.length }, { label: "Pitched", count: pitched }, { label: "Replied", count: replied }, { label: "Listed", count: listed }],
    buckets: [{ label: "0–39", count: b[0] }, { label: "40–59", count: b[1] }, { label: "60–79", count: b[2] }, { label: "80–100", count: b[3] }],
  };
}
