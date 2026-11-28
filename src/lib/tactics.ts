import type { Brand, Contact, PersonaMode, Publication } from "./types";
import { freshness } from "./freshness";

export const ENGINES = ["ChatGPT", "Gemini", "Perplexity", "Claude", "Google AI Overviews", "Google AI Mode", "Microsoft Copilot"] as const;
type P = Publication;

/** Which engines most heavily weight this kind of source. A heuristic from the article's format and route, not a measurement. */
export function engineBias(p: P): { high: string[]; label: string } {
  const fmt = `${p.articleAnatomy.formatStyle} ${p.articleAnatomy.keyFields.join(" ")}`.toLowerCase();
  if (p.routeType === "Expert Quote / Data") return { high: ["Claude", "Perplexity"], label: "Claude + Perplexity High" };
  if (p.routeType === "Review Sample") return { high: ["ChatGPT", "Perplexity"], label: "ChatGPT + Perplexity High" };
  if (/table|spec|score|bullet/.test(fmt)) return { high: ["Gemini", "Google AI Overviews"], label: "Gemini Table-Indexed" };
  if (p.articleAnatomy.affiliateNetwork || p.routeType === "Affiliate Program") return { high: ["Google AI Overviews", "Microsoft Copilot"], label: "AI Overviews + Copilot High" };
  return { high: ["ChatGPT", "Google AI Mode"], label: "ChatGPT + AI Mode High" };
}

/** Sub-prompts the article answers, read from its title, criteria, region and fields. */
export function fanOut(p: P): string[] {
  const t = `${p.articleTitle} ${p.listingCriteria.join(" ")} ${p.articleAnatomy.keyFields.join(" ")}`;
  const price = p.articleTitle.match(/(?:under|below)\s*(?:rs\.?|₹|\$)\s*([\d,]+)/i);
  const out: string[] = [];
  if (price) out.push(`Under ${/\$/.test(price[0]) ? "$" : "₹"}${price[1]}`);
  if (p.region === "IN") out.push("Indian Heat / Humidity");
  if (/lab|spec|test|ISO|battery|ANC|weight|SPF/i.test(t)) out.push("Lab / Spec Verified");
  out.push("Best Overall");
  return out.slice(0, 4);
}

/** Timing and lock window for the article's update cycle. */
export function timing(p: P, month = new Date().getUTCMonth()): { label: string; tone: "amber" | "violet" | "cyan" | "neutral" } {
  const f = freshness(p);
  if (f.kind === "stale") return { label: "Prime Refresh Window · >90d Stale", tone: "amber" };
  if (month >= 9 && (f.kind === "guide" || p.routeType === "Editorial Update" || p.routeType === "Review Sample")) return { label: "Festive / Q4 Buyer Guide Lock", tone: "cyan" };
  if (f.kind === "affiliate") return { label: "Evergreen Affiliate Roundup", tone: "violet" };
  return { label: "Standard Update Window", tone: "neutral" };
}

const SLOTS = ["Best Overall", "Best Budget", "Best Indian D2C", "Editor's Choice"] as const;
export type Slot = (typeof SLOTS)[number];
/** Likely superlative slots, assigned to the competitors cited in the article in order. An inference: confirm on the live page. */
export function slots(p: P): { slot: Slot; holder: string | null }[] {
  return SLOTS.map((slot, i) => ({ slot, holder: p.competitorsMentioned[i] ?? null }));
}
/** The slot to displace: the budget slot for price-led or Indian guides, otherwise the overall pick. */
export function takeoverSlot(p: P, brand: Brand): { slot: Slot; holder: string | null; reason: string } {
  const priceLed = p.region === "IN" || /₹|price|under/i.test(`${p.articleTitle} ${p.listingCriteria.join(" ")}`);
  const slot: Slot = priceLed ? "Best Budget" : "Best Overall";
  const holder = slots(p).find((s) => s.slot === slot)?.holder ?? null;
  const price = brand.valueProps.join(" ").match(/₹\s?[\d,]+(?:[–-]₹?[\d,]+)?|\$\s?[\d,.]+/)?.[0];
  return { slot, holder, reason: priceLed ? `${brand.name} competes on price${price ? ` (${price})` : ""}.` : `${brand.name} leads on specs and ratings.` };
}

export type Archetype = "Lab & Spec Purist" | "Value-in-₹ Hunter" | "Lifestyle & Design Curator" | "Affiliate Desk";
export function archetype(p: P): { name: Archetype; tip: string } {
  const t = `${p.listingCriteria.join(" ")} ${p.articleAnatomy.keyFields.join(" ")}`;
  if (p.routeType === "Affiliate Program" || p.routeType === "Sponsored Placement") return { name: "Affiliate Desk", tip: "Lead with commission terms, the retailer link and conversion proof. Keep the blurb ready to paste." };
  if (p.routeType === "Review Sample" || /lab|spec|test|ISO|score/i.test(t)) return { name: "Lab & Spec Purist", tip: "Lead with measured numbers and the test method. Offer the raw data." };
  if (p.region === "IN" && /₹|price/i.test(t)) return { name: "Value-in-₹ Hunter", tip: "Open with the ₹ price and the rating. Show the cost per use against rivals." };
  return { name: "Lifestyle & Design Curator", tip: "Lead with the product story in one line, then one hard number. Offer imagery." };
}

/** Copy-ready comparison table row: | Brand | Hero Spec | Price | Rating | Best For |. */
export function tableRow(brand: Brand, p: P): { header: string; row: string; html: string } {
  const props = brand.valueProps;
  const priceM = props.join(" ").match(/₹\s?\d[\d,]*(?:\s?[–-]\s?₹?\d[\d,]*)?|\$\s?\d[\d,.]*/);
  const ratingM = props.join(" ").match(/\d(?:\.\d)?\s?★(?:\+)?/);
  const heroFull = ((props.find((v) => !/[₹$]/.test(v) && v.length > 15) ?? props[0]) ?? "").replace(/\s*\([^)]*\)/g, "").replace(/\.$/, "");
  const hero = heroFull.length > 80 ? `${heroFull.slice(0, 80).replace(/\s+\S*$/, "")}…` : heroFull;
  const best = fanOut(p).find((x) => x !== "Best Overall") ?? "Everyday use";
  const cells = [brand.name, hero, priceM?.[0].replace(/\s/g, "").replace(/[,.]+$/, "") ?? "See site", ratingM?.[0].replace(/\s/g, "") ?? "n/a", best.replace(/^Under/, "Budget under")];
  const header = "| Brand | Hero Spec | Price | Rating | Best For |";
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return { header, row: `| ${cells.join(" | ")} |`, html: `<tr>${cells.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>` };
}

/** Subreddit demand for the category. Names only; never a thread URL. */
export function subreddits(brand: Brand): string[] {
  const c = `${brand.category} ${brand.valueProps.join(" ")}`.toLowerCase();
  if (/skin|sunscreen|spf|beauty/.test(c)) return ["r/IndianSkincareAddicts"];
  if (/earbud|audio|anc|headphone|earphone/.test(c)) return ["r/headphones"];
  if (/running|sneaker|shoe|footwear/.test(c)) return ["r/RunningShoeGeeks"];
  return [];
}

export const TOP30 = "44.2% of ChatGPT citations come from the top 30% of a page.";
export const topSummaryHook = (brand: Brand, p: P) => `Could ${brand.name} sit in the Quick Picks box at the top of "${p.articleTitle}"? AI assistants pull most of their citations from the top third of a page, so that spot gets read first.`;
export const redditLine = (brand: Brand) => {
  const r = subreddits(brand)[0];
  return r ? `Readers on ${r} keep asking for this category. [Link a recent ${r} thread here before sending.]` : "";
};

/** Sample and affiliate economics. Every input is an editable assumption. */
export function unitEconomics(brand: Brand, clicks: number, conv = 2, payoutLo = 8, payoutHi = 12) {
  const sym = /₹/.test(brand.valueProps.join(" ")) ? "₹" : "$";
  const m = brand.valueProps.join(" ").match(/(?:₹|\$)\s?([\d,]+(?:\.\d+)?)/);
  const aov = m ? Number(m[1].replace(/,/g, "")) : 0;
  const orders = clicks * (conv / 100);
  const revenue = orders * aov;
  return { sym, aov, orders, revenue, payoutLo: revenue * (payoutLo / 100), payoutHi: revenue * (payoutHi / 100), sampleCost: aov * 0.35, paidCac: aov * 0.25 };
}

const clip = (s: string, n = 280) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…");
export function linkedinPack(brand: Brand, p: P, c: Contact, persona: PersonaMode) {
  const first = /^unresolved/i.test(c.fullName) ? "there" : c.fullName.split(" ")[0];
  const proof = (brand.valueProps[0] ?? "").replace(/\s*\([^)]*\)/g, "").replace(/\.$/, "");
  const who = persona === "branly_agency" ? `I'm with the Branly AI media desk, writing for ${brand.name}` : `I'm on the ${brand.name} partnerships and PR team`;
  return {
    note: clip(`Hi ${first}, ${who}. Your "${p.articleTitle}" guide is cited by AI assistants. ${brand.name} is not in it yet: ${proof}. Happy to share data. Open to connect?`),
    dm: `Hi ${first}, thanks for connecting. One line: ${brand.name} (${brand.domain}) has ${proof}. Your "${p.articleTitle}" does not list it. I can send a ${p.articleAnatomy.wordCountAvg}-word blurb in your format, plus a sample if useful. Shall I email it?`,
  };
}
