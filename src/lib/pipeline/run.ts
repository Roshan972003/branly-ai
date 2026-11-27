import type { Store } from "@/db/store";
import { generateAsset } from "@/lib/copy";
import { publicationFromUrl } from "@/lib/ingest";
import { PERSONAS, type Brand, type Publication } from "@/lib/types";
import { resolveContacts } from "./contacts";
import { generate } from "./gemini";
import { scrapePage } from "./scraper";

export type Step = "scraping" | "contacts" | "analyzing" | "saved" | "cached" | "error";
export type Emit = (step: Step, detail?: { message?: string; warnings?: string[] }) => void;

export async function ingestUrl(rawUrl: string, brand: Brand, store: Store, emit: Emit, existing?: Publication) {
  const pub = publicationFromUrl(rawUrl, brand);
  if (!pub) throw new Error("Not a valid http(s) URL");

  if (existing) Object.assign(pub, { id: existing.id, articleUrl: existing.articleUrl, createdAt: existing.createdAt, outreachStatus: existing.outreachStatus });

  emit("scraping");
  const scrape = await scrapePage(pub.articleUrl, brand);
  Object.assign(pub, {
    region: scrape.region,
    articleTitle: scrape.title || pub.articleTitle,
    brandMentioned: scrape.brandMentioned,
    competitorsMentioned: scrape.competitorsMentioned,
  });

  emit("contacts");
  const { contacts, warnings } = await resolveContacts({ domain: pub.domain, publicationName: pub.name, articleUrl: pub.articleUrl, scrape, topic: pub.articleTitle });
  pub.contacts = contacts.map((c, i) => ({ ...c, id: `${pub.id}_c${i + 1}`, publicationId: pub.id }));

  emit("analyzing");
  try {
    const g = await generate({
      brand, contacts, sourceUrl: pub.articleUrl, publicationName: pub.name,
      competitorsMentioned: pub.competitorsMentioned, article: scrape.markdown,
    });
    Object.assign(pub, g.analysis);
    pub.articleAnatomy = { ...pub.articleAnatomy, scrapeMethod: scrape.scrapeMethod, publishedAt: scrape.publishedAt };
    for (const persona of PERSONAS) {
      pub.assets[persona] = { id: `${pub.id}_${persona}`, publicationId: pub.id, personaMode: persona, ...g.assets[persona], updatedAt: new Date().toISOString() };
    }
  } catch (e) {
    pub.articleAnatomy = { ...pub.articleAnatomy, scrapeMethod: scrape.scrapeMethod, publishedAt: scrape.publishedAt };
    warnings.push(`Gemini step skipped (${(e as Error).message}); saved with template drafts.`);
    for (const persona of PERSONAS) {
      pub.assets[persona] = { id: `${pub.id}_${persona}`, publicationId: pub.id, personaMode: persona, ...generateAsset(brand, pub, persona, 0), updatedAt: new Date().toISOString() };
    }
  }

  await (existing ? store.replacePublication(pub) : store.addPublication(pub));
  emit("saved", { warnings });
}
