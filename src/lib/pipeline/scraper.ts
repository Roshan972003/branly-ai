import type { Brand, Region } from "@/lib/types";
import { GoogleGenAI } from "@/lib/pipeline/genai";
import { IN_DOMAINS, extractBylines, type Bylines } from "@/lib/ingest";
import { mentionsBrand } from "@/lib/mention";
import { FAST_MODEL, withTimeout } from "./gemini";
import { extractJson } from "@/lib/json";

export interface Scrape {
  scrapeMethod: NonNullable<import("@/lib/types").ArticleAnatomy["scrapeMethod"]>;
  title: string;
  publishedAt: string | null;
  markdown: string; // first 6,000 + last 2,000 chars
  author: string | null;
  authorEvidence: string | null;
  bylines: Bylines;
  links: { masthead: string[]; affiliate: string[]; contact: string[] };
  region: Region;
  brandMentioned: boolean;
  competitorsMentioned: string[];
}

const head = 6000;
const tail = 2000;
const NAME = String.raw`[A-Z][\p{L}'’.-]+(?:[ \t]+[A-Z][\p{L}'’.-]+){1,3}`;
const BYLINE = new RegExp(String.raw`(?:^|\n)[\s*_#>-]*(?:By|BY|Written by|Author:?)\s+\[?(${NAME})`, "u");

export const trim = (t: string) => (t.length > head + tail ? `${t.slice(0, head)}\n\n[…trimmed…]\n\n${t.slice(-tail)}` : t);
const has = (text: string, term: string) => new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);

export async function jina(url: string, ms = 6_000): Promise<string> {
  const headers: Record<string, string> = { "User-Agent": "BranlyAI-OutreachResearch/1.0", Accept: "text/plain" };
  if (process.env.JINA_API_KEY) headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  const res = await fetch(`https://r.jina.ai/${url}`, { headers, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`Page fetch failed (${res.status})`);
  return res.text();
}

const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

/** Tier 2: plain fetch, HTML flattened to markdown-ish text (links kept as [text](url)). */
export async function directFetch(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": CHROME, Accept: "text/html" }, signal: AbortSignal.timeout(4_000) });
  if (!res.ok) throw new Error(`Direct fetch failed (${res.status})`);
  const html = await res.text();
  const decode = (t: string) => t.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(amp|quot|apos|lsquo|rsquo|ldquo|rdquo|ndash|mdash|nbsp);/g, (_, k) => ({ amp: "&", quot: '"', apos: "'", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', ndash: "–", mdash: "—", nbsp: " " } as Record<string, string>)[k]);
  const title = decode(html.match(/<title[^>]*>([^<]*)/i)?.[1]?.trim() ?? "");
  const text = html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, "")
    .replace(/<a\s[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, h, t) => {
      try { return `[${t.replace(/<[^>]+>/g, "").trim()}](${new URL(h, url).href})`; } catch { return t; }
    })
    .replace(/<\/(p|div|h\d|li|tr)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n");
  // Meta tags and JSON-LD carry the author even when the visible page has no "By" line. Surface them as "Author:" lines.
  const names = new Set<string>();
  for (const m of html.matchAll(/<meta[^>]+(?:name|property)=["'](?:author|article:author)["'][^>]+content=["']([^"']+)["']/gi)) if (!/^https?:/i.test(m[1])) names.add(m[1].trim());
  for (const m of html.matchAll(/"author"\s*:\s*(\[?\s*\{[^}]*\}(?:\s*,\s*\{[^}]*\})*\s*\]?)/g)) for (const n of m[1].matchAll(/"name"\s*:\s*"([^"]+)"/g)) names.add(n[1].trim());
  const authors = [...names].filter((n) => /^[A-Z]/.test(n)).slice(0, 3).map((n) => `Author: ${n}`).join("\n");
  return `Title: ${title}\nFinal URL: ${res.url}\n${authors ? `${authors}\n` : ""}\n${text}`;
}

/**
 * Tier 2.5: let Gemini read the page from Google's side, which gets past many bot blocks. The answer is trusted only when
 * Gemini reports that it really retrieved the URL; otherwise it may be answering from memory and is discarded.
 */
export async function urlContextFallback(url: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await withTimeout(
    new GoogleGenAI({ apiKey: key }).models.generateContent({
      model: FAST_MODEL,
      config: { tools: [{ urlContext: {} }], temperature: 0 },
      contents: `Read this page: ${url}
Reply with ONLY JSON: {"title": the exact headline, "author": the byline name or null, "editor": the editor credit or null, "summary": 3 to 5 sentences on what the article covers and how entries are formatted, "brandsListed": up to 10 products or brands it lists, "cues": affiliate disclosure, tested/reviewed, sponsored or expert quotes if present}. Use null for anything not on the page. Never guess.`,
    }),
    15_000,
    "Page reading by Gemini",
  );
  const status = res.candidates?.[0]?.urlContextMetadata?.urlMetadata?.[0]?.urlRetrievalStatus;
  if (status !== "URL_RETRIEVAL_STATUS_SUCCESS") throw new Error("Gemini could not retrieve the page");
  const j = extractJson(res.text) as { title?: string; author?: string | null; editor?: string | null; summary?: string; brandsListed?: string[]; cues?: string } | null;
  if (!j?.title) throw new Error("No readable headline");
  return `Title: ${j.title}\n${j.author ? `Author: ${j.author}\n` : ""}${j.editor ? `Edited by ${j.editor}\n` : ""}\n${j.summary ?? ""}\n\nBrands listed: ${(j.brandsListed ?? []).join(", ")}\nCues: ${j.cues ?? ""}`;
}

/** Tier 3: ask Google Search what the page says (works for blocked or paywalled URLs). */
async function searchIndexFallback(url: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Page blocked and GEMINI_API_KEY is not set for the search fallback");
  const res = await withTimeout(
    new GoogleGenAI({ apiKey: key }).models.generateContent({
      model: FAST_MODEL,
      config: { tools: [{ googleSearch: {} }], temperature: 0 },
      contents: `Using Google Search, find the published page at this exact URL: ${url}
Return ONLY JSON: {"headline": string, "summary": string (3-5 sentences on what the article covers), "brandsListed": string[] (brands/products it lists), "cues": string (affiliate disclosure, tested/reviewed, sponsored, expert quotes, if any)}. Use null for a field you cannot find. Never guess.`,
    }),
    10_000,
    "Search fallback",
  );
  const raw = res.text?.match(/\{[\s\S]*\}/)?.[0];
  const j = raw ? (JSON.parse(raw) as { headline?: string; summary?: string; brandsListed?: string[]; cues?: string }) : null;
  if (!j?.headline) throw new Error("Page could not be fetched or found in the search index");
  return `Title: ${j.headline}\n\n${j.summary ?? ""}\n\nBrands listed: ${(j.brandsListed ?? []).join(", ")}\nCues: ${j.cues ?? ""}`;
}

const BLOCKED = /attention required|just a moment|access denied|verify you are human|enable javascript and cookies|are you a robot|403 forbidden|security check|request blocked/i;
const slugTokens = (u: string) => { try { return new Set(new URL(u).pathname.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2)); } catch { return new Set<string>(); } };

/** True when the fetched page really is the requested article: not a block page, and not a redirect to some other page. */
function isTheArticle(requested: string, text: string): boolean {
  if (text.trim().length < 300 || BLOCKED.test(text.slice(0, 700))) return false;
  const fin = text.match(/^Final URL:\s*(\S+)/m)?.[1];
  if (!fin) return true;
  const a = slugTokens(requested), b = slugTokens(fin);
  if (!b.size) return !a.size;
  const shared = [...a].filter((t) => b.has(t)).length;
  return shared >= Math.min(a.size, b.size) * 0.6;
}

async function fetchArticle(url: string): Promise<{ full: string; scrapeMethod: Scrape["scrapeMethod"] }> {
  const started = Date.now();
  try {
    const full = await jina(url);
    if (isTheArticle(url, full)) return { full, scrapeMethod: "Jina" };
  } catch { /* timeout / 403: try the next tier */ }
  try {
    const full = await directFetch(url);
    if (isTheArticle(url, full)) return { full, scrapeMethod: "Direct Fetch" };
  } catch { /* blocked: use the search index */ }
  try {
    return { full: await urlContextFallback(url), scrapeMethod: "URL Context" };
  } catch { /* Gemini could not retrieve it either */ }
  // The last resort needs ~10s. If most of the budget is gone, give up cleanly instead of timing out mid-call.
  if (Date.now() - started > 15_000) throw new Error("Page is blocked and the read budget is used up");
  return { full: await searchIndexFallback(url), scrapeMethod: "Search Index Fallback" };
}

export async function scrapePage(url: string, brand: Brand): Promise<Scrape> {
  const { full, scrapeMethod } = await fetchArticle(url);

  const title = full.match(/^Title:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const bylines = extractBylines(full);
  const by = full.slice(0, 4000).match(BYLINE);
  const links = { masthead: new Set<string>(), affiliate: new Set<string>(), contact: new Set<string>() };
  for (const [, text, href] of full.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g)) {
    const s = `${text} ${href}`.toLowerCase();
    if (/masthead|editorial|contributors|our-team|about/.test(s)) links.masthead.add(href);
    else if (/affiliate|partnership|advertis|brand-studio|media-kit/.test(s)) links.affiliate.add(href);
    else if (/contact|feedback/.test(s)) links.contact.add(href);
  }

  const domain = new URL(url).hostname.replace(/^www\./, "");
  const region: Region =
    domain.endsWith(".in") || IN_DOMAINS.some((d) => domain.endsWith(d)) || (full.match(/₹|\bIndia\b/g)?.length ?? 0) >= 3
      ? "IN"
      : "GLOBAL";

  return {
    scrapeMethod,
    title,
    publishedAt: full.match(/^Published Time:\s*(\S+)/m)?.[1] ?? null,
    markdown: trim(full),
    author: bylines.authors[0]?.name ?? by?.[1] ?? null,
    authorEvidence: bylines.authors[0]?.evidence ?? (by ? by[0].trim().slice(0, 160) : null),
    bylines,
    links: { masthead: [...links.masthead].slice(0, 5), affiliate: [...links.affiliate].slice(0, 5), contact: [...links.contact].slice(0, 3) },
    region,
    brandMentioned: mentionsBrand(full, brand.name, brand.domain),
    competitorsMentioned: brand.competitors.filter((c) => has(full, c)),
  };
}
