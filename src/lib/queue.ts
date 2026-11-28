import type { Publication } from "./types";
import { impactScore } from "./utils";

export interface QueueItem { pub: Publication; kind: "reply" | "followup" | "pitch" | "contact" | "verify"; title: string; detail: string; urgency: number }

const DAY = 86_400_000;
const named = (p: Publication) => p.contacts.some((c) => !/^unresolved/i.test(c.fullName));

/** Days since the last status change, when known. */
export const daysInStatus = (p: Publication, now = Date.now()) => {
  const t = p.articleAnatomy.statusChangedAt ? Date.parse(p.articleAnatomy.statusChangedAt) : NaN;
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((now - t) / DAY));
};

/** What to do next, most urgent first. Follow-up timing follows the Day 0 / Day 4 / Day 9 sequence. */
export function actionQueue(pubs: Publication[], now = Date.now()): QueueItem[] {
  const out: QueueItem[] = [];
  for (const p of pubs) {
    const d = daysInStatus(p, now);
    const s = p.outreachStatus;
    if (s.startsWith("Replied") && p.replyThreads?.length) out.push({ pub: p, kind: "reply", title: "Send your tailored reply", detail: `${p.replyThreads[0].intent}. The editor is waiting.`, urgency: 98 });
    else if (s === "Day 0 Sent" && d !== null && d >= 4) out.push({ pub: p, kind: "followup", title: "Day 4 follow-up is due", detail: `Pitched ${d} days ago. Send the data follow-up.`, urgency: 70 + Math.min(d, 20) });
    else if (s === "Follow-up #1" && d !== null && d >= 5) out.push({ pub: p, kind: "followup", title: "Day 9 closing note is due", detail: `Last message ${d} days ago. Send the final pivot.`, urgency: 65 + Math.min(d, 20) });
    else if (s === "Follow-up #2" && d !== null && d >= 7) out.push({ pub: p, kind: "verify", title: "Check the live page, then close", detail: `Sequence finished ${d} days ago. Verify whether the brand is listed.`, urgency: 55 });
    else if (s === "Ready to Pitch") {
      const imp = impactScore(p);
      if (named(p) && imp >= 60) out.push({ pub: p, kind: "pitch", title: "Send the first pitch", detail: `Impact ${imp}. A named contact is ready.`, urgency: imp - 5 });
      else if (!named(p) && imp >= 60) out.push({ pub: p, kind: "contact", title: "Find a named contact first", detail: `Impact ${imp}, but every contact is a placeholder.`, urgency: imp - 25 });
    }
  }
  return out.sort((a, b) => b.urgency - a.urgency).slice(0, 15);
}
