import type { AssetFields, Brand, Contact, PersonaMode, Publication } from "./types";
import { wordCount } from "./utils";

export const ANGLES = ["Reader gap", "Data-led", "Hands-on test"] as const;

const isUnresolved = (c?: Contact) => !c || /^unresolved/i.test(c.fullName);

export function pickRecipient(pub: Pick<Publication, "routeType" | "contacts">): Contact | undefined {
  const commercial = pub.routeType === "Affiliate Program" || pub.routeType === "Sponsored Placement";
  const order = commercial
    ? ["Affiliate / Partnerships", "Section Editor", "Author"]
    : ["Author", "Section Editor", "Affiliate / Partnerships"];
  for (const role of order) {
    const hit = pub.contacts.find((c) => c.roleCategory === role && !isUnresolved(c));
    if (hit) return hit;
  }
  return pub.contacts[0];
}

const sentence = (s: string) => {
  const t = s.trim().replace(/\.$/, "");
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
};

/** Builds a product blurb shaped like the cited article (word count + bullet/prose format). */
export function buildBlurb(brand: Brand, pub: Pick<Publication, "articleAnatomy">): string {
  const { wordCountAvg, formatStyle, keyFields } = pub.articleAnatomy;
  const cat = brand.category.toLowerCase();
  if (/bullet/i.test(formatStyle)) {
    const n = Math.min(Math.max(keyFields.length, 3), 4, brand.valueProps.length);
    const lines = brand.valueProps.slice(0, n).map((v) => `• ${v.replace(/\.$/, "")}`);
    return [`${brand.name} — ${cat} (${brand.domain})`, ...lines].join("\n");
  }
  const sentences = [
    sentence(`${brand.name} is a ${cat} brand, available at ${brand.domain}`),
    ...brand.valueProps.map(sentence),
  ];
  const out: string[] = [];
  let total = 0;
  for (const s of sentences) {
    const w = wordCount(s);
    if (out.length >= 2 && total + w > wordCountAvg + 4) break;
    out.push(s);
    total += w;
  }
  return out.join(" ");
}

const shortTitle = (t: string) => (t.length > 58 ? t.slice(0, 55).trimEnd() + "…" : t);
const list = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export function generateAsset(
  brand: Brand,
  pub: Pick<
    Publication,
    "name" | "articleTitle" | "articleAnatomy" | "routeType" | "contacts" | "competitorsMentioned" | "brandMentioned"
  >,
  persona: PersonaMode,
  angle = 0,
): AssetFields {
  const a = ((angle % ANGLES.length) + ANGLES.length) % ANGLES.length;
  const to = pickRecipient(pub);
  const greet = `Hi ${isUnresolved(to) ? "team" : to!.fullName.split(" ")[0]},`;
  const title = pub.articleTitle;
  const cat = brand.category.toLowerCase();
  const comps = pub.competitorsMentioned.length ? list(pub.competitorsMentioned.slice(0, 3)) : "other brands";
  const vp = (i: number) => (brand.valueProps[i] ?? brand.valueProps[0] ?? "").replace(/\.$/, "");
  const blurb = buildBlurb(brand, pub);
  const net = pub.articleAnatomy.affiliateNetwork;
  const agency = persona === "branly_agency";

  const intro = agency
    ? `I'm [Your name] at Branly AI. We track which brands ChatGPT, Gemini, Perplexity and Google AI Overviews recommend for "best ${cat}", and I'm writing on behalf of ${brand.name} (${brand.domain}).`
    : `I'm [Your name], founder of ${brand.name} (${brand.domain}), a ${cat} brand.`;
  const sign = agency
    ? `Best,\n[Your name]\nBranly AI, on behalf of ${brand.name}`
    : `Best,\n[Your name]\n${brand.name}`;

  const hooks = [
    pub.brandMentioned
      ? `Thanks for including ${brand.name} in "${title}". We have fresh data for your next update.`
      : `"${title}" is one of the sources AI assistants lean on for this query. It currently lists ${comps}, but not ${brand.name}.`,
    `Here is one data point for your next refresh of "${title}": ${vp(1)}.`,
    `Rather than ask you to take our word for it, we would rather you test ${brand.name} yourselves. "${title}" is the guide our readers' shortlist runs through.`,
  ];

  const asks: Record<string, string> = {
    "Editorial Update": `Would you consider adding ${brand.name} at your next update? Below is a blurb written to your list's format (${pub.articleAnatomy.wordCountAvg}-word, ${pub.articleAnatomy.formatStyle.toLowerCase()}):\n\n${blurb}`,
    "Review Sample": `We would be glad to send a review unit at no cost and with no strings. You keep full editorial control. For reference, here is how we would describe it in your format:\n\n${blurb}`,
    "Expert Quote / Data": `We can supply an expert quote plus the underlying test data for the piece, with methodology you can check. A blurb in your format, if useful:\n\n${blurb}`,
    "Affiliate Program": `Do you run an affiliate program${net ? ` (we see ${net})` : ""} for products on this list? We would like to join it and make sure the listing is easy to monetise. Blurb in your format:\n\n${blurb}`,
    "Sponsored Placement": `Could you share your commercial formats and rates for this guide? Happy to supply a blurb in your format so the placement matches the surrounding entries:\n\n${blurb}`,
  };

  const pitchSubject = [
    {
      "Editorial Update": `Suggestion for "${shortTitle(title)}": ${brand.name}`,
      "Review Sample": `Review unit for your ${cat} coverage: ${brand.name}`,
      "Expert Quote / Data": `Data and a quote for "${shortTitle(title)}"`,
      "Affiliate Program": `Affiliate partnership: ${brand.name}`,
      "Sponsored Placement": `Placement enquiry: ${brand.name} in "${shortTitle(title)}"`,
    }[pub.routeType],
    `New test data for your ${cat} guide: ${brand.name}`,
    `Can we send you a sample? ${brand.name} x ${pub.name}`,
  ][a]!;

  const pitchBody = `${greet}\n\n${intro}\n\n${hooks[a]}\n\n${asks[pub.routeType]}\n\n${sign}`;

  const followUpDay4Subject = `Re: ${pitchSubject}`;
  const followUpDay4Body = `${greet}\n\nA quick follow-up with some category context. ${
    agency
      ? `In our latest benchmark of AI-assistant answers for "best ${cat}", ${comps} appear in [X%] of responses and ${brand.name} in [Y%]. Articles like "${shortTitle(title)}" are among the most-cited sources behind that gap. [Replace X and Y with your benchmark figures before sending.]`
      : `Since we last wrote, we pulled together the numbers behind ${brand.name}: ${vp(2)}. Happy to share the raw data and methodology.`
  }\n\nIf it helps, I can send the data as a one-page brief for the desk.\n\n${sign}`;

  const pivots: Record<string, string> = {
    "Editorial Update": `If a listing is not the right fit right now, would a sample unit or an affiliate arrangement work better? Either is fine on our side.`,
    "Expert Quote / Data": `If a quote is not needed, we can offer a sample unit for hands-on testing, or set up affiliate terms if that suits you better.`,
    "Review Sample": `If a review unit is not possible, we can offer exclusive first-look data, or affiliate commission terms on any resulting coverage.`,
    "Affiliate Program": `If the affiliate route is not open, we can send a sample unit for testing, or discuss a clearly labelled commercial placement.`,
    "Sponsored Placement": `If a paid format is not the right fit, we can send a sample for an independent review, or join your affiliate programme instead.`,
  };
  const followUpDay9Subject = `Last note: ${brand.name} x ${pub.name}`;
  const followUpDay9Body = `${greet}\n\nLast note from me on this. ${pivots[pub.routeType]}\n\n${
    agency ? `I'm happy to coordinate directly with the ${brand.name} team on whichever route you prefer.` : `I can turn this around quickly on my side.`
  } If the timing is wrong, no problem, just say so and I will stop here.\n\n${sign}`;

  return {
    pitchSubject,
    pitchBody,
    publicationBlurb: blurb,
    followUpDay4Subject,
    followUpDay4Body,
    followUpDay9Subject,
    followUpDay9Body,
  };
}
