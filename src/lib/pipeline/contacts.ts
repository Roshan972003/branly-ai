import type { Contact, RoleCategory } from "@/lib/types";
import { liSearch } from "@/db/seed";
import { GoogleGenAI } from "@/lib/pipeline/genai";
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

/** True when the URL is on the publication site itself. Only such a source can verify an address. */
const sameSite = (url: string, domain: string) => {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    const root = domain.replace(/^www\./, "").split(".").slice(-2).join(".");
    return h === root || h.endsWith(`.${root}`);
  } catch { return false; }
};
const NOT_PERSON = /\b(team|desk|staff|admin|editors?|buyers?|deals?|discount|offers?|news|reviews?|guide|media|digital|online|group|brand|studio|support)\b/i;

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

/** Hunter call that falls back to HUNTER_API_KEY_2 when the first key is out of quota or rejected. */
async function hunterGet(path: string, ms: number) {
  const keys = [process.env.HUNTER_API_KEY, process.env.HUNTER_API_KEY_2].filter((k): k is string => !!k);
  if (!keys.length) throw new Error(NOT_SET("HUNTER_API_KEY", "public email lookup"));
  let err: unknown;
  for (const k of keys) {
    try {
      return await json(`https://api.hunter.io/v2/${path}${path.includes("?") ? "&" : "?"}api_key=${k}`, {}, ms);
    } catch (e) {
      err = e;
      if (!/ 4(01|03|29)$/.test((e as Error).message)) throw e;
    }
  }
  throw err;
}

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
    const d = await hunterGet(`domain-search?domain=${encodeURIComponent(domain)}&limit=5`, 4_000); // Hunter is capped at 4s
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
    const msg = r.reason instanceof Error && /not set|timed out/.test(r.reason.message) ? r.reason.message : / 429$/.test(r.reason?.message ?? "") ? `${label} quota is used up for now, so the email finder is off. Page bylines and profile pages still work.` : `${label} step failed: ${r.reason?.message ?? r.reason}`;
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
      if (NOT_PERSON.test(name)) continue;
      const existing = [...found.values()].find((c) => c.fullName.toLowerCase() === name.toLowerCase());
      const role = existing?.roleCategory ?? roleOf(e.position ?? "");
      if (!role || (!existing && found.has(role))) continue;
      found.set(role, make({
        ...existing, fullName: name, roleCategory: role, jobTitle: e.position ?? existing?.jobTitle ?? role, email: e.value,
        verificationStatus: sameSite(src.uri, domain) ? "Verified Public Source" : "Likely Address (Unverified)", provenanceUrl: src.uri,
        provenanceSnippet: sameSite(src.uri, domain) ? `Email found on the publication site${src.extracted_on ? ` (extracted ${src.extracted_on})` : ""}` : `Hunter found this address on a third-party page (${new URL(src.uri).hostname}), not on the publication site. Check before sending.`,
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
  // Where no named person or form was found, point at the publication's real contact or advertising page.
  if (!form && [...found.values()].some((c) => !c.contactFormUrl)) {
    let probe = cache?.get(`${root}#form`);
    if (!probe) { probe = Promise.allSettled([findContactPage(domain)]) as Promise<PromiseSettledResult<unknown>[]>; cache?.set(`${root}#form`, probe); }
    const r = (await probe)[0] as PromiseSettledResult<string | null> | undefined;
    const page = r?.status === "fulfilled" ? r.value : null;
    if (page) for (const [role, c] of found) if (!c.contactFormUrl) found.set(role, { ...c, contactFormUrl: page });
  }
  // Find the person's address: their profile page on the publication, then Hunter's email finder (labelled unverified).
  for (const [role, c] of found) {
    if (c.email || /^unresolved|desk$/i.test(c.fullName) || NOT_PERSON.test(c.fullName)) continue;
    const prof = await profileContacts(c.fullName, scrape.markdown, domain);
    let next: ResolvedContact = { ...c, email: prof.email ?? c.email, linkedinUrl: prof.linkedin ?? c.linkedinUrl };
    if (prof.email) next = { ...next, verificationStatus: "Verified Public Source", provenanceUrl: prof.page!, provenanceSnippet: `Email listed on ${c.fullName}'s public profile page`, confidenceScore: Math.max(c.confidenceScore, 85) };
    else {
      const f = await finderEmail(domain, c.fullName);
      if (f) next = { ...next, email: f.email, verificationStatus: f.source && sameSite(f.source, domain) ? "Verified Public Source" : "Likely Address (Unverified)", provenanceUrl: f.source ?? c.provenanceUrl, provenanceSnippet: f.source && sameSite(f.source, domain) ? `Email found on the publication site via Hunter` : f.source ? `Hunter found this address on a third-party page (${new URL(f.source).hostname}), not on the publication site. Check before sending.` : `Address inferred by Hunter's pattern match for ${domain} (${f.score}% confidence). Not confirmed on a public page; check before sending.`, confidenceScore: Math.max(c.confidenceScore, Math.min(f.score, 70)) };
    }
    found.set(role, next);
  }
  return { contacts: ROLES.map((r) => found.get(r)!), warnings };
}

/** Hunter email finder for a named person. Returns a public source when Hunter has one; otherwise the address is only a pattern match. */
async function finderEmail(domain: string, fullName: string): Promise<{ email: string; score: number; source?: string } | null> {
  const [first, ...rest] = fullName.split(/\s+/);
  const last = rest.join(" ");
  if (!(process.env.HUNTER_API_KEY || process.env.HUNTER_API_KEY_2) || !first || !last) return null;
  try {
    const d = await hunterGet(`email-finder?domain=${encodeURIComponent(domain)}&first_name=${encodeURIComponent(first)}&last_name=${encodeURIComponent(last)}`, 4_000);
    const e = d.data?.email as string | null;
    const score = Number(d.data?.score ?? 0);
    return e && score >= 50 ? { email: e, score, source: d.data?.sources?.[0]?.uri } : null;
  } catch {
    return null;
  }
}

/** The author's profile page, found from the name's link in the article. Reads a public mailto and LinkedIn link only. */
export async function profileContacts(name: string, markdown: string, domain: string): Promise<{ email?: string; linkedin?: string; page?: string }> {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const url = markdown.match(new RegExp(`\\[${esc}\\]\\((https?://[^)\\s]+)\\)`))?.[1];
  if (!url) return {};
  try {
    const u = new URL(url);
    if (u.hostname.replace(/^www\./, "").split(".").slice(-2).join(".") !== domain.split(".").slice(-2).join(".")) return {};
    const html = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" }, signal: AbortSignal.timeout(4_000) }).then((r) => (r.ok ? r.text() : ""));
    const email = html.match(/mailto:([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/i)?.[1];
    const li = html.match(/https?:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/[\w%-]+/i)?.[0];
    return { email, linkedin: li && slugMatches(li, name) ? li : undefined, page: email || li ? url : undefined };
  } catch {
    return {};
  }
}

const CONTACT_PATHS = ["/contact", "/contact-us", "/contact-us/", "/about/contact", "/advertise", "/advertise-with-us", "/write-for-us", "/about"];

/** First real contact or advertising page on the site. A page counts only if it loads without redirecting somewhere unrelated. */
async function findContactPage(domain: string): Promise<string | null> {
  const base = `https://${domain}`;
  const results = await Promise.all(CONTACT_PATHS.map(async (path) => {
    try {
      const res = await fetch(base + path, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" }, signal: AbortSignal.timeout(3_000) });
      const final = new URL(res.url);
      const stayed = final.hostname.replace(/^www\./, "").endsWith(domain.replace(/^www\./, "")) && /contact|advertis|write|about/i.test(final.pathname);
      return res.ok && stayed ? res.url : null;
    } catch {
      return null;
    }
  }));
  return results.find(Boolean) ?? null;
}
