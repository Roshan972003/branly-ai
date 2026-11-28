export interface EngineAnswer { engine: string; answer: string; sources: { title: string; url: string }[] }

/** Perplexity answers with live web search and returns its citations directly. Needs PERPLEXITY_API_KEY. */
export function parsePerplexity(json: unknown): EngineAnswer | null {
  const j = json as { choices?: { message?: { content?: string } }[]; citations?: unknown; search_results?: { title?: string; url?: string }[] };
  const answer = j?.choices?.[0]?.message?.content?.trim();
  if (!answer) return null;
  const urls = Array.isArray(j.citations) ? (j.citations as unknown[]).filter((u): u is string => typeof u === "string") : [];
  const fromResults = (j.search_results ?? []).filter((r) => r.url).map((r) => ({ title: r.title ?? "", url: r.url! }));
  const sources = fromResults.length ? fromResults.map((r) => ({ title: r.title, url: r.url })) : urls.map((url) => ({ title: "", url }));
  return { engine: "Perplexity", answer, sources };
}

export async function askPerplexity(question: string, apiKey: string): Promise<EngineAnswer> {
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: process.env.PERPLEXITY_MODEL || "sonar", messages: [{ role: "user", content: `A shopper in India asks: "${question}". Answer in under 150 words, naming the specific brands and products you would recommend, best first.` }] }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`Perplexity answered ${res.status}`);
  const parsed = parsePerplexity(await res.json());
  if (!parsed) throw new Error("Perplexity returned no answer");
  return parsed;
}

/** Which brands an answer names, in order of first mention, and the brand's position among them. */
export function rankBrands(answer: string, brand: string, competitors: string[]) {
  const norm = (t: string) => t.toLowerCase().replace(/[’']/g, "");
  const text = norm(answer);
  const named = [brand, ...competitors].map((n) => ({ n, at: text.indexOf(norm(n)) })).filter((h) => h.at >= 0).sort((a, b) => a.at - b.at).map((h) => h.n);
  const idx = named.indexOf(brand);
  return { brandsNamed: named, mentioned: idx >= 0, position: idx >= 0 ? idx + 1 : null };
}
