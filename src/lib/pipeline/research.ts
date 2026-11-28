import { GoogleGenAI } from "@/lib/pipeline/genai";
import { z } from "zod";
import type { BrandPatch } from "@/db/store";
import { extractJson, looseBrandFacts } from "@/lib/json";
import type { Visibility } from "@/lib/types";
import { FAST_MODEL, withTimeout } from "./gemini";
import { host, normalizeUrl, resolveUrl } from "./harvest";

const facts = z.object({
  name: z.string().min(1),
  domain: z.string().min(3),
  category: z.string().min(3),
  competitors: z.array(z.string().min(1)).min(1).max(10),
  valueProps: z.array(z.string().min(5)).min(1).max(8),
  buyerQuestion: z.string().optional(),
});

const factsPrompt = (name: string) => `Research the brand "${name}" with Google Search. Reply with ONE JSON object and nothing else (no markdown fences):
{"name": official brand name, "domain": official website domain only e.g. "wakefit.co", "category": concise category e.g. "Orthopedic Mattresses & Sleep Solutions", "competitors": [top 5 direct competitors in India and globally], "valueProps": [exactly 4 factual proof points with real prices (₹ or $), ratings, certifications or specs found in search; no hype; omit anything unverified], "buyerQuestion": the question shoppers ask AI assistants in this category}
Never invent facts or prices.`;

const urlPrompt = (name: string) => `Run exactly ONE Google search for: "best ${name} alternatives and competitors India 2026 buying guide". Do not search again. From that one result page, reply with ONLY a JSON array of up to 8 article URLs (listicles, comparisons or buying guides) exactly as shown in the results. No prose. Never invent a URL.`;

const JUNK = /(^|\.)(growjo|owler|craft|semrush|similarweb|zoominfo|crunchbase|tracxn|cbinsights|glassdoor|ambitionbox|merchantdata|bouncewatch|distillintelligence|leadiq|rocketreach|tofler|zaubacorp|adsrvr|doubleclick|googleadservices|croma|reliancedigital|tatacliq|vijaysales)\./i;
const SKIP = /(^|\.)(youtube\.com|youtu\.be|facebook\.com|instagram\.com|twitter\.com|x\.com|tiktok\.com|pinterest\.[a-z.]+|linkedin\.com|reddit\.com|quora\.com|wikipedia\.org|amazon\.[a-z.]+|flipkart\.com|myntra\.com|nykaa\.com|ajio\.com)$/i;

const bareDomain = (d: string) => d.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "");

/** Illustrative baseline: leader first, the brand near the bottom. Clearly labelled demo data in the UI. */
function baseline(name: string, competitors: string[], question: string): Visibility {
  const rivals = competitors.filter((c) => c.toLowerCase() !== name.toLowerCase()).slice(0, 5);
  const pct = [62.5, 50, 37.5, 25, 18.8];
  const shares = [...rivals.map((n, i) => ({ name: n, pct: pct[i] ?? 12.5 })), { name, pct: 12.5 }].sort((a, b) => b.pct - a.pct);
  return { question, diagnosis: "Missing from answer", visibilityPct: 12.5, leader: rivals[0] ?? "", leaderPct: pct[0], avgRank: 4, sentiment: 75, shares: shares.slice(0, 6), monthlyAnswers: 50000, baseCtr: 0.015 };
}

/** House-style voice guide built from the brand's own numbers, so it never needs a model call. */
function voiceFrom(valueProps: string[]) {
  const nums = [...new Set(valueProps.join(" ").match(/(?:₹|\$)\s?\d[\d,]*(?:\.\d+)?|\d(?:\.\d)?\s?★|ISO\s?\d+(?::\d+)?|\d+\s?(?:dB|h|hrs|%)/g) ?? [])].slice(0, 3);
  return `Branly House Style: Plain language, short sentences, signal over noise. Lead with ${nums.length ? nums.join(", ") : "the brand's strongest verified numbers"}. Zero marketing fluff.`;
}

/** One grounded Gemini call (no JSON mime type: that conflicts with search grounding) that turns a company name into a brand record. */
export async function researchBrandWithSources(name: string, apiKey: string, timeoutMs = 40_000): Promise<{ brand: BrandPatch & { visibility: Visibility }; sourceUris: string[] }> {
  const res = await withTimeout(
    new GoogleGenAI({ apiKey }).models.generateContent({ model: FAST_MODEL, config: { tools: [{ googleSearch: {} }], temperature: 0 }, contents: factsPrompt(name) }),
    timeoutMs,
    "Brand research",
  );
  const text = res.text ?? "";
  let parsed = facts.safeParse(extractJson(text));
  if (!parsed.success) parsed = facts.safeParse(looseBrandFacts(text));
  if (!parsed.success) throw new Error(`Research returned data that could not be read for "${name}". Try the full brand name.`);
  const f = parsed.data;
  const props = f.valueProps.slice(0, 4);
  const sourceUris = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).map((c) => c.web?.uri).filter((u): u is string => !!u);
  return {
    brand: {
      name: f.name, domain: bareDomain(f.domain), category: f.category, competitors: f.competitors.slice(0, 5), valueProps: props,
      voiceGuide: voiceFrom(props),
      visibility: baseline(f.name, f.competitors, f.buyerQuestion ?? `What are the best ${f.category.toLowerCase()} in India?`),
    },
    sourceUris,
  };
}

export async function researchBrand(name: string, apiKey: string, timeoutMs = 40_000) {
  return (await researchBrandWithSources(name, apiKey, timeoutMs)).brand;
}

/** Real listicle URLs from a grounded search. Redirects are resolved, social/video/PDF links and the brand's own site are dropped. */
export async function discoverUrls(name: string, ownDomain: string, apiKey: string, timeoutMs = 38_000): Promise<string[]> {
  const res = await withTimeout(
    new GoogleGenAI({ apiKey }).models.generateContent({ model: FAST_MODEL, config: { tools: [{ googleSearch: {} }], temperature: 0 }, contents: urlPrompt(name) }),
    timeoutMs,
    "Listicle search",
  );
  const listed = extractJson(res.text, "array");
  let urls = Array.isArray(listed) ? listed.filter((u): u is string => typeof u === "string") : [];
  if (!urls.length) urls = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).map((c) => c.web?.uri).filter((u): u is string => !!u);
  return cleanUrls(urls, ownDomain);
}

/** Resolves redirects, then drops dead links, duplicates, social/video/PDF links and the brand's own site. */
export async function cleanUrls(urls: string[], ownDomain: string): Promise<string[]> {
  const resolved = await Promise.all(urls.slice(0, 12).map((u) => resolveUrl(u, 4_000)));
  const own = bareDomain(ownDomain);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of resolved) {
    const n = r && normalizeUrl(r);
    if (!n || seen.has(n) || host(n) === own || SKIP.test(host(n)) || JUNK.test(host(n)) || /\.pdf(\?|$)/i.test(n) || new URL(n).pathname.length < 2) continue;
    seen.add(n);
    out.push(n);
  }
  return out.slice(0, 8);
}

const categoryPrompts = (category: string) => {
  const cat = category.replace(/\s*&\s*/g, " and ").toLowerCase();
  return [`best ${cat} in India 2026`, `top ${cat} buying guide`];
};

/**
 * Fast "Discover More": two single-search grounded calls in parallel (about 20s), redirects resolved, dead links,
 * social/video/PDF links, the brand's own site and anything in `exclude` removed. Each URL carries the query that found it.
 */
export async function discoverCategoryUrls(brand: { category: string; domain: string }, opts: { apiKey: string; exclude: Set<string>; limit?: number; timeoutMs?: number }): Promise<{ items: { url: string; prompt: string }[]; found: number }> {
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  const queries = categoryPrompts(brand.category);
  const runs = await Promise.allSettled(
    queries.map(async (q) => {
      const res = await withTimeout(
        ai.models.generateContent({
          model: FAST_MODEL,
          config: { tools: [{ googleSearch: {} }], temperature: 0 },
          contents: `Run exactly ONE Google search for: "${q}". Do not search again. From that one result page, reply with ONLY a JSON array of up to 8 article URLs (listicles, roundups or buying guides) exactly as shown in the results. No prose. Never invent a URL.`,
        }),
        opts.timeoutMs ?? 40_000,
        `Search "${q}"`,
      );
      const listed = extractJson(res.text, "array");
      let urls = Array.isArray(listed) ? listed.filter((u): u is string => typeof u === "string") : [];
      if (!urls.length) urls = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).map((c) => c.web?.uri).filter((u): u is string => !!u);
      return { q, urls };
    }),
  );
  const raw = runs.flatMap((r) => (r.status === "fulfilled" ? r.value.urls.map((url) => ({ url, prompt: r.value.q })) : []));
  const cleaned = await Promise.all(raw.map(async (r) => ({ prompt: r.prompt, url: (await cleanUrls([r.url], brand.domain))[0] })));
  const seen = new Set(opts.exclude);
  const items: { url: string; prompt: string }[] = [];
  // Alternate between the two queries so one cannot crowd out the other.
  const lanes = queries.map((q) => cleaned.filter((c) => c.prompt === q && c.url));
  for (let i = 0; items.length < (opts.limit ?? 10) && lanes.some((l) => l[i]); i++) {
    for (const l of lanes) {
      const c = l[i];
      if (c?.url && !seen.has(c.url) && items.length < (opts.limit ?? 10)) { seen.add(c.url); items.push({ url: c.url, prompt: c.prompt }); }
    }
  }
  return { items, found: raw.length };
}
