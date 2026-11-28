import { getStore } from "@/db/store";
import { PERSONAS, type PersonaMode, type Publication } from "@/lib/types";
import { daysInStatus } from "@/lib/queue";
import { impactScore } from "@/lib/utils";

const DAY = 86_400_000;
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10).replace(/-/g, "");
const fold = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545 requires lines of at most 75 octets. */
const wrap = (line: string) => (line.length <= 73 ? line : line.match(/.{1,72}/g)!.map((p, i) => (i ? " " + p : p)).join("\r\n"));

/**
 * A subscribable iCalendar feed of what to do next: follow-ups that come due (Day 4 after the first pitch, Day 9 after the
 * Day 4 message) and the highest-priority first pitches. Paste the URL into Google Calendar, Outlook or Apple Calendar.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const persona: PersonaMode = PERSONAS.find((x) => x === q.get("persona")) ?? "branly_agency";
  const snap = await getStore().getSnapshot();
  const brand = snap.brands.find((b) => b.id === q.get("brandId")) ?? snap.brands[0];
  if (!brand) return new Response("No brand", { status: 404 });
  const pubs = snap.publications.filter((p) => p.brandId === brand.id);
  const now = Date.now();
  const origin = new URL(req.url).origin;
  const who = (p: Publication) => p.contacts.find((c) => !/^unresolved/i.test(c.fullName));

  const events: { uid: string; date: string; title: string; desc: string }[] = [];
  for (const p of pubs) {
    const d = daysInStatus(p, now);
    const at = p.articleAnatomy.statusChangedAt ? Date.parse(p.articleAnatomy.statusChangedAt) : NaN;
    const base = `${p.name}: ${p.articleTitle}\n${p.articleUrl}${who(p) ? `\nContact: ${who(p)!.fullName} (${who(p)!.roleCategory})` : ""}`;
    if (p.outreachStatus === "Day 0 Sent" && d !== null) events.push({ uid: `${p.id}-d4`, date: ymd(at + 4 * DAY), title: `Day 4 follow-up: ${p.name} (${brand.name})`, desc: base });
    else if (p.outreachStatus === "Follow-up #1" && d !== null) events.push({ uid: `${p.id}-d9`, date: ymd(at + 5 * DAY), title: `Day 9 closing note: ${p.name} (${brand.name})`, desc: base });
    else if (p.outreachStatus === "Follow-up #2" && d !== null) events.push({ uid: `${p.id}-verify`, date: ymd(at + 7 * DAY), title: `Check if listed: ${p.name} (${brand.name})`, desc: base });
  }
  const first = pubs.filter((p) => p.outreachStatus === "Ready to Pitch" && !p.brandMentioned).sort((a, b) => impactScore(b) - impactScore(a)).slice(0, 5);
  first.forEach((p, i) => events.push({ uid: `${p.id}-pitch`, date: ymd(now + (i + 1) * DAY), title: `Send first pitch: ${p.name} (${brand.name})`, desc: `${p.articleTitle}\n${p.articleUrl}\nOpen the pitch: ${origin}` }));

  const stamp = new Date(now).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Branly AI//Outreach//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${fold(`Branly AI follow-ups: ${brand.name} (${persona === "branly_agency" ? "Branly AI Desk" : "Client Direct"})`)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.uid}@branly-ai`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${e.date}`, wrap(`SUMMARY:${fold(e.title)}`), wrap(`DESCRIPTION:${fold(e.desc)}`), "TRANSP:TRANSPARENT", "END:VEVENT"]),
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="${brand.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-follow-ups.ics"`, "Cache-Control": "no-store" },
  });
}
