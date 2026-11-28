import type { Store } from "@/db/store";
import { generateAsset } from "@/lib/copy";
import { publicationFromUrl } from "@/lib/ingest";
import { liSearch } from "@/db/seed";
import { PERSONAS, type Brand, type Publication } from "@/lib/types";
import { resolveContacts, type DomainCache } from "./contacts";
import { generate, withTimeout } from "./gemini";
import { scrapePage, type Scrape } from "./scraper";

export type Step = "scraping" | "contacts" | "analyzing" | "saved" | "cached" | "error";
export type Emit = (step: Step, detail?: { message?: string; warnings?: string[] }) => void;

/** Hard caps per stage so one slow site can never stall a batch: 26s to read the page, 8s for contacts, 20s for copy. */
const READ_MS = 26_000;
const CONTACT_MS = 8_000;
const COPY_MS = 20_000;

export interface IngestMeta { buyerPrompt?: string; engines?: string[]; competitorsCited?: string[]; citationShare?: number }

export async function ingestUrl(rawUrl: string, brand: Brand, store: Store, emit: Emit, existing?: Publication, extra: { cache?: DomainCache; meta?: IngestMeta } = {}) {
  const pub = publicationFromUrl(rawUrl, brand);
  if (!pub) throw new Error("Not a valid http(s) URL");

  if (existing) Object.assign(pub, { id: existing.id, articleUrl: existing.articleUrl, createdAt: existing.createdAt, outreachStatus: existing.outreachStatus, replyThreads: existing.replyThreads ?? [] });
  if (existing) {
    // The stub's contacts and drafts were built for a throwaway id. Point them at the row being replaced,
    // or saving them (for example when the site blocks scraping) breaks the foreign keys.
    pub.contacts = pub.contacts.map((c, i) => ({ ...c, id: `${pub.id}_c${i + 1}`, publicationId: pub.id }));
    for (const k of PERSONAS) { const a = pub.assets[k]; if (a) pub.assets[k] = { ...a, id: `${pub.id}_${k}`, publicationId: pub.id }; }
  }

  const citation = extra.meta && (extra.meta.buyerPrompt || extra.meta.engines?.length || extra.meta.competitorsCited?.length || extra.meta.citationShare !== undefined)
    ? { prompt: extra.meta.buyerPrompt, engines: extra.meta.engines, competitors: extra.meta.competitorsCited, share: extra.meta.citationShare }
    : existing?.articleAnatomy.citation;

  emit("scraping");
  let scrape: Scrape;
  try {
    scrape = await withTimeout(scrapePage(pub.articleUrl, brand), READ_MS, "Page read");
  } catch (e) {
    // The site blocked us or was too slow. Keep the article in the workspace with template drafts instead of failing.
    pub.competitorsMentioned = [...new Set(extra.meta?.competitorsCited ?? [])];
    pub.articleAnatomy = { ...pub.articleAnatomy, ...(citation ? { citation } : {}) };
    await (existing ? store.replacePublication(pub) : store.addPublication(pub));
    emit("saved", { warnings: [`${new URL(pub.articleUrl).hostname}: page could not be read (${(e as Error).message}). Saved with template drafts; re-run live analysis later.`] });
    return;
  }
  if (/^https?:\/\//i.test(scrape.title.trim()) || /adsrvr|doubleclick|googleadservices/i.test(pub.articleUrl)) throw new Error("Not an article page (no readable title)");
  Object.assign(pub, {
    region: scrape.region,
    articleTitle: scrape.title || pub.articleTitle,
    brandMentioned: scrape.brandMentioned,
    competitorsMentioned: [...new Set([...scrape.competitorsMentioned, ...(extra.meta?.competitorsCited ?? [])])],
  });

  emit("contacts");
  const warnings: string[] = [];
  let contacts = pub.contacts.map(({ id, publicationId, ...c }) => (void id, void publicationId, c));
  try {
    const r = await withTimeout(resolveContacts({ domain: pub.domain, publicationName: pub.name, articleUrl: pub.articleUrl, scrape, topic: pub.articleTitle, cache: extra.cache }), CONTACT_MS, "Contact lookup");
    contacts = r.contacts;
    warnings.push(...r.warnings);
  } catch (e) {
    warnings.push(`${(e as Error).message}; contacts left as placeholders.`);
    // The page byline needs no network, so keep it even when the lookup timed out.
    const by = scrape.bylines?.authors[0];
    if (by) contacts = contacts.map((c) => (c.roleCategory === "Author" ? { ...c, fullName: by.name, jobTitle: "Author", linkedinUrl: liSearch(by.name, pub.name), verificationStatus: "Verified Public Source" as const, provenanceSnippet: by.evidence, confidenceScore: 85 } : c));
  }
  pub.contacts = contacts.map((c, i) => ({ ...c, id: `${pub.id}_c${i + 1}`, publicationId: pub.id }));

  emit("analyzing");
  try {
    const g = await withTimeout(generate({
      brand, contacts, sourceUrl: pub.articleUrl, publicationName: pub.name,
      competitorsMentioned: pub.competitorsMentioned, article: scrape.markdown,
    }), COPY_MS, "Copy generation");
    Object.assign(pub, g.analysis);
    pub.articleAnatomy = { ...pub.articleAnatomy, scrapeMethod: scrape.scrapeMethod, publishedAt: scrape.publishedAt, ...(citation ? { citation } : {}) };
    for (const persona of PERSONAS) {
      pub.assets[persona] = { id: `${pub.id}_${persona}`, publicationId: pub.id, personaMode: persona, ...g.assets[persona], updatedAt: new Date().toISOString() };
    }
  } catch (e) {
    pub.articleAnatomy = { ...pub.articleAnatomy, scrapeMethod: scrape.scrapeMethod, publishedAt: scrape.publishedAt, ...(citation ? { citation } : {}) };
    warnings.push(`Gemini step skipped (${(e as Error).message}); saved with template drafts.`);
    for (const persona of PERSONAS) {
      pub.assets[persona] = { id: `${pub.id}_${persona}`, publicationId: pub.id, personaMode: persona, ...generateAsset(brand, pub, persona, 0), updatedAt: new Date().toISOString() };
    }
  }

  await (existing ? store.replacePublication(pub) : store.addPublication(pub));
  emit("saved", { warnings });
}
