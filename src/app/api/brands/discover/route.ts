import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { cleanUrls, discoverUrls, researchBrandWithSources } from "@/lib/pipeline/research";

export const maxDuration = 60;

const body = z.object({ brandName: z.string().trim().min(2).max(80) });
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

/**
 * Fast brand intelligence only (name, domain, category, rivals, proof points, listicle URLs). The brand is saved
 * immediately and returned with its URLs; the client then analyses the articles in small chunks via /api/ingest.
 * Always answers with JSON: { ok: true, brand, citedArticleUrls } or { ok: false, error }.
 */
export async function POST(req: Request) {
  try {
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Provide a brand name (2-80 characters)", 400);
    const key = process.env.GEMINI_API_KEY;
    if (!key) return fail("GEMINI_API_KEY is not set, so brand research is unavailable", 500);
    const { brandName } = parsed.data;

    // Run both searches together. The brand facts are required; the URL list is best-effort.
    const [factsRes, urlsRes] = await Promise.allSettled([researchBrandWithSources(brandName, key, 40_000), discoverUrls(brandName, "", key, 32_000)]);
    if (factsRes.status === "rejected") {
      const m = factsRes.reason instanceof Error ? factsRes.reason.message : String(factsRes.reason);
      return fail(/timed out/i.test(m) ? `Research took too long. Try again, or use the full brand name. (${m})` : m, /timed out/i.test(m) ? 504 : 502);
    }
    const facts = factsRes.value.brand;

    const store = getStore();
    const { brands } = await store.getSnapshot();
    const dup = brands.find((b) => b.domain.replace(/^www\./, "").toLowerCase() === facts.domain);
    if (dup) return fail(`${dup.name} (${dup.domain}) already exists. Switch to it from the brand menu.`, 409);

    const brand = await store.addBrand(facts);
    const own = facts.domain;
    const dropOwn = (u: string) => !new URL(u).hostname.replace(/^www\./, "").endsWith(own);
    let citedArticleUrls = urlsRes.status === "fulfilled" ? urlsRes.value.filter(dropOwn) : [];
    // The dedicated search can be slow. Fall back to the pages the brand-research search already read.
    if (citedArticleUrls.length < 3) {
      const extra = (await cleanUrls(factsRes.value.sourceUris, own)).filter((u) => dropOwn(u) && !citedArticleUrls.includes(u));
      citedArticleUrls = [...citedArticleUrls, ...extra].slice(0, 8);
    }
    return NextResponse.json({
      ok: true,
      brand,
      citedArticleUrls,
      ...(urlsRes.status === "rejected" || !citedArticleUrls.length ? { warning: "No live listicle URLs were found. Use Discover More or Ingest URLs to add articles." } : {}),
    });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Unexpected error while researching the brand", 500);
  }
}
