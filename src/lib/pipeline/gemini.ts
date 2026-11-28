import { GoogleGenAI } from "@/lib/pipeline/genai";
import { z } from "zod";
import { ROUTES, type ArticleAnatomy, type Brand, type RouteType } from "@/lib/types";
import type { ResolvedContact } from "./contacts";

export const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
export const FAST_MODEL = process.env.GEMINI_FAST_MODEL || "gemini-2.5-flash";
export const withTimeout = <T,>(p: Promise<T>, ms: number, what: string) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`${what} timed out (${ms / 1000}s)`)), ms))]);

const asset = z.object({
  pitchSubject: z.string(), pitchBody: z.string(), publicationBlurb: z.string(),
  followUpDay4Subject: z.string(), followUpDay4Body: z.string(),
  followUpDay9Subject: z.string(), followUpDay9Body: z.string(),
});
const assets = z.object({ branly_agency: asset, brand_direct: asset });
const analysis = z.object({
  routeType: z.enum(ROUTES),
  listingCriteria: z.array(z.string()).min(1).max(6),
  articleAnatomy: z.object({
    wordCountAvg: z.number(), formatStyle: z.string(), keyFields: z.array(z.string()),
    affiliateNetwork: z.string().nullable(), evidenceSnippet: z.string(), sourceUrl: z.string(),
  }),
});
const full = analysis.extend({ assets });
const assetsOnly = z.object({ assets });

export type AssetPair = z.infer<typeof assets>;
export interface Known { routeType: RouteType; listingCriteria: string[]; articleAnatomy: ArticleAnatomy }
export type Generated = { analysis?: Pick<z.infer<typeof full>, "routeType" | "listingCriteria" | "articleAnatomy">; assets: AssetPair };

/** One Gemini call: analyses the article (unless `known` is given) and drafts both personas' copy. */
export async function generate(opts: {
  brand: Brand;
  contacts: ResolvedContact[] | { fullName: string; roleCategory: string; verificationStatus: string }[];
  sourceUrl: string;
  publicationName: string;
  competitorsMentioned: string[];
  article?: string; // trimmed markdown
  known?: Known; // regenerate: skip re-analysis
  note?: string;
}): Promise<Generated> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const { brand, known } = opts;
  const resolved = opts.contacts.filter((c) => !/^unresolved/i.test(c.fullName)).map((c) => `${c.fullName} (${c.roleCategory}, ${c.verificationStatus})`);

  const prompt = [
    `You prepare outreach for getting a brand listed in a third-party article that AI assistants cite.`,
    `BRAND: ${brand.name} (${brand.domain}), ${brand.category}. Competitors: ${brand.competitors.join(", ")}.`,
    `PROOF POINTS (the only facts you may state about the brand):\n- ${brand.valueProps.join("\n- ")}`,
    `BRAND VOICE GUIDE: ${brand.voiceGuide}`,
    `PUBLICATION: ${opts.publicationName}. Competitors already listed: ${opts.competitorsMentioned.join(", ") || "none"}.`,
    `RESOLVED CONTACTS: ${resolved.join("; ") || "none"}. Greet the best-fit contact by first name, else "Hi team,".`,
    known
      ? `ARTICLE ANALYSIS (already done, do not redo): route=${known.routeType}; criteria=${known.listingCriteria.join(" | ")}; format=${known.articleAnatomy.formatStyle}; target words=${known.articleAnatomy.wordCountAvg}; fields=${known.articleAnatomy.keyFields.join(", ")}; affiliate=${known.articleAnatomy.affiliateNetwork ?? "none"}.`
      : `ARTICLE (${opts.sourceUrl}; start and end of the page only):\n${opts.article}`,
    known
      ? ""
      : `ANALYSIS RULES: classify routeType from evidence (affiliate links/disclosures -> Affiliate Program; "tested/reviewed" with supplied units -> Review Sample; expert quotes or data -> Expert Quote / Data; paid/sponsored labels -> Sponsored Placement; otherwise Editorial Update). evidenceSnippet must be a short verbatim quote from the article. sourceUrl must be ${opts.sourceUrl}. affiliateNetwork only if visible in the text, else null.`,
    `COPY RULES: write BOTH assets. branly_agency = Branly AI, a third-party AI-visibility analyst writing on behalf of the brand. brand_direct = the brand's founder writing directly. Each email under 170 words, pitch tailored to the route. publicationBlurb is written in the article's own format and length (match the word count and bullet/prose style) and is identical in substance for both personas. Day 4 = category data / AI-visibility benchmark hook; Day 9 = pivot to affiliate, commercial or sample offer fitting the route. Sign with "[Your name]". NEVER invent statistics, quotes, phone numbers or emails: use the placeholders [X%] and [Y%] for benchmark figures. Follow the voice guide. House style: short sentences, exact numbers from the proof points, no buzzwords or filler.`,
    opts.note ? `USER NOTE (apply to all copy): ${opts.note}` : "",
  ].filter(Boolean).join("\n\n");

  const ai = new GoogleGenAI({ apiKey: key });
  const res = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { responseMimeType: "application/json", responseJsonSchema: z.toJSONSchema(known ? assetsOnly : full), temperature: 0.7 },
  });
  const json = JSON.parse(res.text ?? "");
  if (known) return { assets: assetsOnly.parse(json).assets };
  const out = full.parse(json);
  return {
    analysis: { routeType: out.routeType, listingCriteria: out.listingCriteria, articleAnatomy: { ...out.articleAnatomy, sourceUrl: opts.sourceUrl } },
    assets: out.assets,
  };
}
