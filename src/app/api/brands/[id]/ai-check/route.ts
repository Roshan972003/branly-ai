import { GoogleGenAI } from "@/lib/pipeline/genai";
import { NextResponse } from "next/server";
import { getStore } from "@/db/store";
import { FAST_MODEL, withTimeout } from "@/lib/pipeline/gemini";
import { cleanUrls } from "@/lib/pipeline/research";
import { host } from "@/lib/pipeline/harvest";
import type { LiveCheck, Visibility } from "@/lib/types";
import { askPerplexity, rankBrands } from "@/lib/engines";

export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });
const norm = (t: string) => t.toLowerCase().replace(/[’']/g, "");

/**
 * A real, single-sample measurement: asks Gemini with Google Search the brand's tracked buyer question, then reports whether the brand
 * was named, where it ranked among named brands, and which sources the answer cited (marking which ones the workspace already tracks).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const engine = new URL(req.url).searchParams.get("engine") === "perplexity" ? "perplexity" : "gemini";
    const key = process.env.GEMINI_API_KEY;
    const pkey = process.env.PERPLEXITY_API_KEY;
    if (engine === "perplexity" && !pkey) return fail("PERPLEXITY_API_KEY is not set, so the Perplexity check is unavailable", 400);
    if (engine === "gemini" && !key) return fail("GEMINI_API_KEY is not set, so live checks are unavailable", 500);
    const store = getStore();
    const { brands, publications } = await store.getSnapshot();
    const brand = brands.find((b) => b.id === id);
    if (!brand) return fail("Unknown brand", 404);
    const question = brand.visibility?.question || `What are the best ${brand.category.toLowerCase()} in India?`;

    if (engine === "perplexity") {
      const r = await askPerplexity(question, pkey!);
      const { brandsNamed, mentioned, position } = rankBrands(r.answer, brand.name, brand.competitors);
      const tracked = new Set(publications.filter((p) => p.brandId === id).map((p) => p.domain.replace(/^www\./, "")));
      const sources: LiveCheck["sources"] = r.sources.slice(0, 10).map((s) => { const domain = host(s.url); return { title: s.title || domain, url: s.url, domain, tracked: [...tracked].some((t) => domain === t || domain.endsWith(`.${t}`)) }; });
      const live: LiveCheck = { checkedAt: new Date().toISOString(), engine: "Perplexity", question, mentioned, position, brandsNamed, answer: r.answer, sources };
      const cur: Visibility = brand.visibility ?? { question, diagnosis: "Missing from answer", visibilityPct: 0, leader: "", leaderPct: 0, avgRank: 0, sentiment: 0, shares: [] };
      await store.setVisibility(id, { ...cur, live });
      return NextResponse.json({ ok: true, live });
    }

    const res = await withTimeout(
      new GoogleGenAI({ apiKey: key! }).models.generateContent({
        model: FAST_MODEL,
        config: { tools: [{ googleSearch: {} }], temperature: 0 },
        contents: `A shopper in India asks an AI assistant: "${question}". Answer as that assistant would, in under 150 words, naming the specific brands and products you would recommend, best first. Use Google Search.`,
      }),
      45_000,
      "Live AI check",
    );
    const answer = (res.text ?? "").trim();
    if (!answer) return fail("The AI returned an empty answer. Try again.", 502);

    // Which brands did the answer name, in order of first mention?
    const text = norm(answer);
    const candidates = [brand.name, ...brand.competitors];
    const hits = candidates
      .map((n) => ({ n, at: text.indexOf(norm(n)) }))
      .filter((h) => h.at >= 0)
      .sort((a, b) => a.at - b.at);
    const brandsNamed = hits.map((h) => h.n);
    const idx = brandsNamed.findIndex((n) => n === brand.name);

    // Sources the answer cited. Grounding links are redirects, so resolve them to the real article.
    const chunks = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).map((c) => ({ uri: c.web?.uri, title: c.web?.title ?? "" })).filter((c): c is { uri: string; title: string } => !!c.uri);
    const resolved = await Promise.all(chunks.slice(0, 10).map(async (c) => ({ title: c.title, url: (await cleanUrls([c.uri], ""))[0] ?? null })));
    const tracked = new Set(publications.filter((p) => p.brandId === id).map((p) => p.domain.replace(/^www\./, "")));
    const seen = new Set<string>();
    const sources: LiveCheck["sources"] = [];
    for (const r of resolved) {
      if (!r.url || seen.has(r.url)) continue;
      seen.add(r.url);
      const domain = host(r.url);
      sources.push({ title: r.title || domain, url: r.url, domain, tracked: [...tracked].some((t) => domain === t || domain.endsWith(`.${t}`)) });
    }

    const live: LiveCheck = { checkedAt: new Date().toISOString(), engine: "Gemini + Google Search", question, mentioned: idx >= 0, position: idx >= 0 ? idx + 1 : null, brandsNamed, answer, sources };
    const cur: Visibility = brand.visibility ?? { question, diagnosis: "Missing from answer", visibilityPct: 0, leader: "", leaderPct: 0, avgRank: 0, sentiment: 0, shares: [] };
    await store.setVisibility(id, { ...cur, live });
    return NextResponse.json({ ok: true, live });
  } catch (e) {
    const m = e instanceof Error ? e.message : "Live check failed";
    return fail(/timed out/i.test(m) ? "The AI took too long to answer. Try again." : m, /timed out/i.test(m) ? 504 : 500);
  }
}
