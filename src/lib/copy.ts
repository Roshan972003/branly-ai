import type { AssetFields, Brand, Contact, PersonaMode, Publication } from "./types";
import { wordCount } from "./utils";
import { freshnessHook } from "./freshness";

export const ANGLES = ["Reader gap", "Data-led", "Hands-on test"] as const;

/** Lower-cases ordinary words but keeps acronyms (ANC, SPF) intact. */
const lowerCategory = (c: string) => c.replace(/\b[A-Z][a-z]+\b/g, (w) => w.toLowerCase());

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
  return (/^[a-z]+[A-Z]/.test(t) ? t : t.charAt(0).toUpperCase() + t.slice(1)) + ".";
};

/** Builds a product blurb shaped like the cited article (word count + bullet/prose format). */
export function buildBlurb(brand: Brand, pub: Pick<Publication, "articleAnatomy">): string {
  const { wordCountAvg, formatStyle, keyFields } = pub.articleAnatomy;
  const cat = lowerCategory(brand.category);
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
  const cat = lowerCategory(brand.category);
  const comps = pub.competitorsMentioned.length ? list(pub.competitorsMentioned.slice(0, 3)) : "other brands";
  const vp = (i: number) => (brand.valueProps[i] ?? brand.valueProps[0] ?? "").replace(/\.$/, "");
  const blurb = buildBlurb(brand, pub);
  const net = pub.articleAnatomy.affiliateNetwork;
  const agency = persona === "branly_agency";

  const intro = agency
    ? `I'm [Your name], AI Visibility & Media Desk at Branly AI. We track what ChatGPT, Gemini, Perplexity, Claude and Copilot say when buyers ask for the best ${cat}. I write on behalf of ${brand.name} (${brand.domain}).`
    : `I'm [Your name] from the ${brand.name} Partnerships & PR Team (${brand.domain}). We make ${cat}.`;
  const sign = agency
    ? `Best,\n[Your name]\nAI Visibility & Media Desk, Branly AI\noutreach@branly.ai`
    : `Best,\n[Your name]\n${brand.name} Partnerships & PR Team\n${brand.domain}`;

  const hooks = [
    pub.brandMentioned
      ? `Thanks for listing ${brand.name} in "${title}". We have new data for your next update.`
      : agency
        ? `Our AI visibility audit across ChatGPT, Gemini and Perplexity shows "${title}" is cited when buyers ask about ${cat}. It names ${comps}. It does not name ${brand.name}.`
        : `${vp(0)}. "${title}" names ${comps}. It does not list ${brand.name} yet.`,
    `One number for "${title}": ${vp(1)}.`,
    agency
      ? `Test ${brand.name} yourself. "${title}" is where your readers' shortlist starts.`
      : `We would rather you test ${brand.name} yourself. We can send a review unit direct from the brand.`,
  ];

  const asks: Record<string, string> = {
    "Editorial Update": `Add ${brand.name} at your next update. Blurb in your list's format (${pub.articleAnatomy.wordCountAvg} words, ${pub.articleAnatomy.formatStyle.toLowerCase()}):\n\n${blurb}`,
    "Review Sample": agency ? `We will send a review unit. No strings. You keep editorial control. Blurb in your format:\n\n${blurb}` : `We will dispatch a review unit direct from ${brand.name}. No strings. You keep editorial control. Blurb in your format:\n\n${blurb}`,
    "Expert Quote / Data": `We can supply a quote and the test data behind it. Method included. Blurb in your format:\n\n${blurb}`,
    "Affiliate Program": agency ? `Do you run an affiliate programme${net ? ` (we see ${net})` : ""}? We want to join it. Blurb in your format:\n\n${blurb}` : `Do you run an affiliate programme${net ? ` (we see ${net})` : ""}? We would like to join it and offer direct commission terms. Blurb in your format:\n\n${blurb}`,
    "Sponsored Placement": `Send your rates and formats for this guide. We will match the blurb to the entries around it:\n\n${blurb}`,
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
    `Sample for ${pub.name}: ${brand.name}`,
  ][a]!;

  const pitchBody = `${greet}\n\n${intro}\n\n${hooks[a]}\n\n${asks[pub.routeType]}\n\n${sign}`;

  const followUpDay4Subject = `Re: ${pitchSubject}`;
  const followUpDay4Body = `${greet}\n\n${
    agency
      ? `Benchmark data. For "best ${cat}", ${comps} appear in [X%] of AI answers. ${brand.name} appears in [Y%]. "${shortTitle(title)}" is one of the sources behind that gap. [Fill X and Y from your benchmark before sending.]`
      : `Numbers on ${brand.name}: ${vp(2)}. Raw data and method on request.`
  }\n\nI can send a one-page brief for your desk.\n\n${sign}`;

  const pivots: Record<string, string> = {
    "Editorial Update": `If a listing does not fit now, we can send a sample unit or set up affiliate terms. Your call.`,
    "Expert Quote / Data": `If you do not need a quote, we can send a sample unit or set up affiliate terms.`,
    "Review Sample": `If a review unit is not possible, we can share first-look data or affiliate terms on any coverage.`,
    "Affiliate Program": `If the affiliate route is closed, we can send a sample unit or discuss a labelled commercial placement.`,
    "Sponsored Placement": `If a paid format does not fit, we can send a sample for independent review or join your affiliate programme.`,
  };
  const followUpDay9Subject = `Last note: ${brand.name} x ${pub.name}`;
  const followUpDay9Body = `${greet}\n\nLast note from me. ${pivots[pub.routeType]}\n\n${
    agency ? `I will coordinate with the ${brand.name} team on whichever route you pick.` : `I can turn this around fast.`
  } If the timing is wrong, say so and I will stop.\n\n${sign}`;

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

export const PITCH_ANGLES = ["AI Citation Gap", "Hard Spec / Lab Proof", "90-Day Article Refresh", "Affiliate / Commercial"] as const;

/** Subject and opening hook for one of four strategic pitch angles. Uses only stored article and brand facts. */
export function angleCopy(brand: Brand, pub: Pick<Publication, "name" | "articleTitle" | "articleAnatomy" | "competitorsMentioned" | "brandMentioned">, angle: number, persona: PersonaMode = "branly_agency"): { subject: string; hook: string } {
  const title = pub.articleTitle;
  const short = shortTitle(title);
  const vp = (i: number) => (brand.valueProps[i] ?? brand.valueProps[0] ?? "").replace(/\.$/, "");
  const comps = pub.competitorsMentioned.length ? list(pub.competitorsMentioned.slice(0, 3)) : "other brands";
  const net = pub.articleAnatomy.affiliateNetwork;
  switch (((angle % 4) + 4) % 4) {
    case 0:
      return { subject: `AI citation gap in "${short}": ${brand.name}`, hook: persona === "branly_agency" ? `Our AI visibility audit shows "${title}" is cited${brand.visibility ? ` when buyers ask: "${brand.visibility.question}"` : ""}. It names ${comps}. ${pub.brandMentioned ? `It names ${brand.name}.` : `It does not name ${brand.name}.`}` : `${vp(0)}. "${title}" names ${comps}. ${pub.brandMentioned ? `It lists ${brand.name}.` : `It does not list ${brand.name} yet.`}` };
    case 1:
      return { subject: `Spec data for "${short}": ${brand.name}`, hook: `Hard numbers for "${title}": ${vp(0)}. Also: ${vp(1)}.` };
    case 2:
      return { subject: `Refresh for "${short}": new data from ${brand.name}`, hook: freshnessHook(pub, brand) };
    default:
      return { subject: `Affiliate terms for "${short}": ${brand.name}`, hook: `We want to be easy to list and easy to monetise on "${title}"${net ? ` (${net})` : ""}. ${vp(3) || vp(0)}.` };
  }
}

/** Swaps the opening hook paragraph (3rd paragraph of template pitches), or inserts it after the greeting for custom bodies. */
export function applyHook(body: string, hook: string, previous: string | null): string {
  if (previous && body.includes(previous)) return body.replace(previous, hook);
  const parts = body.split("\n\n");
  if (parts.length >= 5) { parts[2] = hook; return parts.join("\n\n"); }
  parts.splice(1, 0, hook);
  return parts.join("\n\n");
}
