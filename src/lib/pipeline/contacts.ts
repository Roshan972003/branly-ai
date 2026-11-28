import type { Contact, RoleCategory } from "@/lib/types";
import { liSearch } from "@/db/seed";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { FAST_MODEL, withTimeout } from "./gemini";
import { jina, type Scrape } from "./scraper";

export type ResolvedContact = Omit<Contact, "id" | "publicationId">;
/** Domain-level lookups (masthead pages, Hunter, grounded search) shared by every article from the same publication in one batch. */
export type DomainCache = Map<string, Promise<PromiseSettledResult<unknown>[]>>;
const NOT_SET = (k: string, what: string) => `${k} is not set: ${what} skipped.`;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const isLinkedIn = (u?: string | null): u is string => !!u && /^https?:\/\/([\w-]+\.)?linkedin\.com\/in\//i.test(u);
const slugMatches = (url: string, name: string) => name.toLowerCase().split(/\s+/).some((t) => t.length > 2 && url.toLowerCase().includes(t));

const roleOf = (title: string): RoleCategory | null =>
  /commerce|affiliate|partnership|brand studio|\bPR\b|communications/i.test(title) ? "Affiliate / Partnerships" : /editor/i.test(title) ? "Section Editor" : null;

const NAME = String.raw`[A-Z][\p{L}'’-]+ [A-Z][\p{L}'’-]+(?: [A-Z][\p{L}'’-]+)?`;
const NAME_TITLE = new RegExp(String.raw`(${NAME})\s*[,|–—-]\s*([^.|\n]{0,50}?(?:Editor|Commerce|Affiliate|Partnership)[^.|\n]{0,30})`, "gu");

function* namesAndTitles(text: string): Generator<[string, string]> {
  for (const m of text.matchAll(NAME_TITLE)) yield [m[1], m[2]];
  const stacked = new RegExp(String.raw`\n[*#_\s\[]*(${NAME})[*_\]\s]*\n+[*_\s]*([^\n]{0,60}(?:Editor|Commerce|Affiliate|Partnership)[^\n]{0,30})`, "gu");
  for (const m of text.matchAll(stacked)) yield [m[1], m[2]];
}

const json = async (url: string, init: RequestInit, ms = 8_000) => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} returned ${res.status}`);
  return res.json();
};

interface Serp { organic?: { link: string; snippet?: string }[] }
const ROLES: RoleCategory[] = ["Author", "Section Editor", "Affiliate / Partnerships"];
const gPerson = z.object({
  fullName: z.string(), roleCategory: z.string(), jobTitle: z.string().nullish(), linkedinUrl: z.string().nullish(),
  sourcePageUrl: z.string().nullish(), evidenceQuote: z.string().nullish(),
});

/** Runs masthead scrape, Serper, Gemini grounded search and Hunter in parallel (15s ceiling on the Gemini call). */
export async function resolveContacts(opts: {
  domain: string;
  publicationName: string;
  articleUrl: string;
  scrape: Scrape;
  topic?: string;
  cache?: DomainCache;
}): Promise<{ contacts: ResolvedContact[]; warnings: string[] }> {
  const { domain, publicationName, articleUrl, scrape, topic, cache } = opts;
  const warnings: string[] = [];
  const found = new Map<RoleCategory, ResolvedContact>();
  const form = scrape.links.affiliate[0] ?? scrape.links.contact[0] ?? null;
  const mailDomain = domain.split(".").slice(-2).join(".");
  const ownDomain = (u?: string | null): u is string => {
    try {
      const x = new URL(u ?? "");
      return x.protocol === "https:" && (x.hostname === mailDomain || x.hostname.endsWith(`.${mailDomain}`));
    } catch {
      return false;
    }
  };
  const make = (c: Partial<ResolvedContact> & Pick<ResolvedContact, "fullName" | "roleCategory">): ResolvedContact => ({
    jobTitle: c.roleCategory,
    email: null,
    linkedinUrl: liSearch(c.fullName, publicationName),
    contactFormUrl: form,
    verificationStatus: "Needs Manual LinkedIn",
    provenanceUrl: articleUrl,
    provenanceSnippet: "",
    confidenceScore: 40,
    ...c,
  });

  // (A) Masthead / about / advertise pages via Jina, 5s each, in parallel
  const masthead = async (): Promise<ResolvedContact[]> => {
    const base = `https://${domain}`;
    const pages = [...new Set([...scrape.links.masthead, ...scrape.links.affiliate, ...scrape.links.contact, `${base}/masthead`, `${base}/about`, `${base}/advertise`])].slice(0, 6);
    const texts = await Promise.all(pages.map((u) => jina(u, 5000).then((t) => [u, t.slice(0, 8000)] as const).catch(() => null)));
    const out: ResolvedContact[] = [];
    for (const page of texts) {
      if (!page) continue;
      const [url, text] = page;
      const mails = [...text.matchAll(EMAIL)].map((m) => m[0]).filter((e) => e.toLowerCase().endsWith(mailDomain));
      for (const [name, title] of namesAndTitles(text)) {
        const role = roleOf(title);
        if (!role) continue;
        out.push(make({
          fullName: name, roleCategory: role, jobTitle: title.trim(), email: mails.find((e) => slugMatches(e.split("@")[0], name)) ?? null,
          verificationStatus: "Masthead Confirmed", provenanceUrl: url, provenanceSnippet: `${name}, ${title.trim()} (listed on ${new URL(url).pathname})`, confidenceScore: 80,
        }));
      }
      if (/advertis|partner|affiliate|brand-studio|media-kit/i.test(url)) {
        const inbox = mails.find((e) => /advertis|partner|affiliate|commerce|brand|media|sales/i.test(e));
        out.push(make({
          fullName: "Partnerships desk", roleCategory: "Affiliate / Partnerships", jobTitle: "Advertising & partnerships", email: inbox ?? null, contactFormUrl: url,
          verificationStatus: "Masthead Confirmed", provenanceUrl: url, provenanceSnippet: `Public ${inbox ? "inbox" : "enquiry page"} listed at ${new URL(url).pathname}`, confidenceScore: 60,
        }));
      }
    }
    return out;
  };

  // (B) Optional Serper masthead search; inactive or missing keys are skipped silently
  const serper = async (): Promise<ResolvedContact[]> => {
    const key = process.env.SERPER_API_KEY;
    if (!key) return [];
    try {
      const r: Serp = await json("https://google.serper.dev/search", {
        method: "POST", headers: { "X-API-KEY": key, "Content-Type": "application/json" },
        body: JSON.stringify({ q: `site:${domain} ("masthead" OR "editorial" OR "contributors" OR "affiliate" OR "partnerships")`, num: 8 }),
      });
      return (r.organic ?? []).flatMap((o) =>
        [...(o.snippet ?? "").matchAll(NAME_TITLE)].flatMap((m) => {
          const role = roleOf(m[2]);
          return role ? [make({
            fullName: m[1], roleCategory: role, jobTitle: m[2].trim(), provenanceUrl: o.link, provenanceSnippet: (o.snippet ?? "").slice(0, 240), confidenceScore: 75,
            verificationStatus: /masthead|about|editorial|team|contributors/i.test(o.link) ? "Masthead Confirmed" : "Verified Public Source",
          })] : [];
        }),
      );
    } catch (e) {
      if (!/ 40[13]$/.test((e as Error).message)) throw e;
      return [];
    }
  };

  // (C) Gemini + Google Search grounding (fast model, 15s ceiling)
  const grounded = async (): Promise<ResolvedContact[]> => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error(NOT_SET("GEMINI_API_KEY", "web search resolution"));
    const res = await withTimeout(
      new GoogleGenAI({ apiKey: key }).models.generateContent({
        model: FAST_MODEL,
        config: { tools: [{ googleSearch: {} }], temperature: 0 },
        contents: `Using Google Search, find ONLY publicly indexed contacts at ${publicationName} (${domain}).
Article: "${scrape.title || topic || ""}" (${articleUrl}). Known author: ${scrape.author ?? "unknown"}.
Return ONLY a JSON array (max 3) of {"fullName","roleCategory","jobTitle","linkedinUrl","sourcePageUrl","evidenceQuote"} with roleCategory one of "Author", "Section Editor" (editor for this article's category), "Affiliate / Partnerships" (affiliate / commercial / partnerships / brand-studio lead).
linkedinUrl must be a linkedin.com/in/ URL or null. sourcePageUrl is the public page where you found the person. evidenceQuote is a short verbatim quote from it. Omit anyone you cannot find. Never guess names, emails or URLs.`,
      }),
      15_000,
      "Gemini search",
    );
    const chunks = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).map((c) => c.web?.uri).filter((u): u is string => !!u);
    const raw = res.text?.match(/\[[\s\S]*\]/)?.[0];
    if (!raw) return [];
    return z.array(gPerson).parse(JSON.parse(raw)).flatMap((p) => {
      const role = ROLES.find((r) => r === p.roleCategory);
      const li = isLinkedIn(p.linkedinUrl) ? p.linkedinUrl : null;
      const liOk = !!li && slugMatches(li, p.fullName);
      const page = ownDomain(p.sourcePageUrl) ? p.sourcePageUrl : isLinkedIn(p.sourcePageUrl) ? p.sourcePageUrl : null;
      const provenanceUrl = page ?? chunks[0];
      if (!role || !p.fullName || !provenanceUrl) return []; // no real source link: drop
      const status = liOk ? "Verified Public Source" : ownDomain(page) && /contact|masthead|about|advertis/i.test(page) ? "Masthead Confirmed" : "Needs Manual LinkedIn";
      return [make({
        fullName: p.fullName, roleCategory: role, jobTitle: p.jobTitle ?? role, linkedinUrl: li ?? liSearch(p.fullName, publicationName),
        contactFormUrl: ownDomain(page) && /advertis|partner|contact/i.test(page) ? page : form,
        verificationStatus: status, provenanceUrl,
        provenanceSnippet: (p.evidenceQuote ?? `Found via Google Search grounding: ${p.fullName}`).slice(0, 240),
        confidenceScore: status === "Needs Manual LinkedIn" ? 40 : 65,
      })];
    });
  };

  // (D) Hunter: only emails with a public source; guessed emails are never exposed
  type H = { value: string; confidence: number; first_name?: string; last_name?: string; position?: string; sources?: { uri: string; extracted_on?: string }[] };
  const hunter = async (): Promise<H[]> => {
    const key = process.env.HUNTER_API_KEY;
    if (!key) throw new Error(NOT_SET("HUNTER_API_KEY", "public email lookup"));
    const d = await json(`https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(domain)}&limit=5&api_key=${key}`, {}, 4_000); // Hunter is capped at 4s
    return ((d.data?.emails ?? []) as H[]).filter((e) => e.sources?.length && e.first_name && e.last_name);
  };

  const root = domain.split(".").slice(-2).join(".");
  const rejected = (msg: string): PromiseRejectedResult => ({ status: "rejected", reason: new Error(msg) });

  // 1) Byline contacts come straight from the page already fetched. No network, no model.
  const bylineAuthors = scrape.bylines?.authors?.length ? scrape.bylines.authors : scrape.author ? [{ name: scrape.author, evidence: scrape.authorEvidence ?? "Byline on the cited article" }] : [];

  // 2) Hunter domain lookup, capped at 4s and shared across a domain's articles.
  let hunterP = cache?.get(`${root}#hunter`);
  if (!hunterP) { hunterP = Promise.allSettled([hunter()]) as Promise<PromiseSettledResult<unknown>[]>; cache?.set(`${root}#hunter`, hunterP); }
  const h = ((await hunterP)[0] ?? rejected("Hunter lookup failed")) as PromiseSettledResult<H[]>;
  const hunterFound = h.status === "fulfilled" && h.value.length > 0;

  // 3) Only when there is neither a page byline nor a Hunter contact, run the slower search, capped at 6s.
  let m: PromiseSettledResult<ResolvedContact[]> = { status: "fulfilled", value: [] };
  let s2: PromiseSettledResult<ResolvedContact[]> = m;
  let g: PromiseSettledResult<ResolvedContact[]> = m;
  if (!bylineAuthors.length && !hunterFound) {
    let slowP = cache?.get(`${root}#slow`);
    if (!slowP) {
      slowP = withTimeout(Promise.allSettled([masthead(), serper(), grounded()]), 6_000, "Fallback contact lookup").catch((e: Error) => [rejected(e.message), rejected(e.message), rejected(e.message)] as PromiseSettledResult<unknown>[]) as Promise<PromiseSettledResult<unknown>[]>;
      cache?.set(`${root}#slow`, slowP);
    }
    [m, s2, g] = (await slowP) as PromiseSettledResult<ResolvedContact[]>[];
  }
  const s = s2;
  const seenWarn = new Set<string>();
  for (const [label, r] of [["Masthead", m], ["Serper", s], ["Gemini search", g], ["Hunter", h]] as const) {
    if (r.status !== "rejected") continue;
    const msg = r.reason instanceof Error && /not set|timed out/.test(r.reason.message) ? r.reason.message : `${label} step failed: ${r.reason?.message ?? r.reason}`;
    if (!seenWarn.has(msg)) { seenWarn.add(msg); warnings.push(msg); }
  }

  // Merge by priority: page byline > masthead > Serper > Gemini; Hunter adds public emails.
  bylineAuthors.slice(0, 1).forEach((a) => {
    found.set("Author", make({
      fullName: a.name, roleCategory: "Author", jobTitle: "Author", contactFormUrl: null,
      verificationStatus: "Verified Public Source", provenanceSnippet: a.evidence, confidenceScore: 85,
    }));
  });
  if (scrape.bylines?.editor) {
    found.set("Section Editor", make({
      fullName: scrape.bylines.editor.name, roleCategory: "Section Editor", jobTitle: "Editor", contactFormUrl: null,
      verificationStatus: "Verified Public Source", provenanceSnippet: scrape.bylines.editor.evidence, confidenceScore: 80,
    }));
  }
  for (const list of [m, s, g]) {
    if (list.status !== "fulfilled") continue;
    for (const c of list.value) {
      const cur = found.get(c.roleCategory);
      if (!cur) found.set(c.roleCategory, c);
      else if (cur.fullName.toLowerCase() === c.fullName.toLowerCase() && isLinkedIn(c.linkedinUrl) && slugMatches(c.linkedinUrl, c.fullName) && !isLinkedIn(cur.linkedinUrl))
        found.set(c.roleCategory, { ...cur, linkedinUrl: c.linkedinUrl, confidenceScore: Math.min(cur.confidenceScore + 5, 100) });
    }
  }
  if (h.status === "fulfilled") {
    for (const e of h.value) {
      const src = e.sources![0];
      const name = `${e.first_name} ${e.last_name}`;
      const existing = [...found.values()].find((c) => c.fullName.toLowerCase() === name.toLowerCase());
      const role = existing?.roleCategory ?? roleOf(e.position ?? "");
      if (!role || (!existing && found.has(role))) continue;
      found.set(role, make({
        ...existing, fullName: name, roleCategory: role, jobTitle: e.position ?? existing?.jobTitle ?? role, email: e.value,
        verificationStatus: "Verified Public Source", provenanceUrl: src.uri,
        provenanceSnippet: `Email found on public page${src.extracted_on ? ` (extracted ${src.extracted_on})` : ""}`,
        confidenceScore: Math.max(existing?.confidenceScore ?? 0, e.confidence),
      }));
    }
  }

  // Anything still unresolved stays an explicit placeholder; nothing is guessed.
  for (const [role, label] of [["Author", "Article author"], ["Section Editor", "Section editor"], ["Affiliate / Partnerships", "Partnerships lead"]] as const) {
    if (!found.has(role)) {
      found.set(role, make({
        fullName: `Unresolved: ${label}`, roleCategory: role, jobTitle: label, confidenceScore: 10,
        linkedinUrl: liSearch(label, publicationName),
        provenanceSnippet: "No public source found. Check the byline and masthead manually; no contact details were invented.",
      }));
    }
  }
  return { contacts: ROLES.map((r) => found.get(r)!), warnings };
}
