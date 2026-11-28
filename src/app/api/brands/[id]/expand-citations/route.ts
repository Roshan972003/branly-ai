import { NextResponse } from "next/server";
import { getStore } from "@/db/store";
import { normalizeUrl } from "@/lib/pipeline/harvest";
import { discoverCategoryUrls } from "@/lib/pipeline/research";

export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

/**
 * Chunk-safe "Discover More": returns up to 10 new, de-duplicated listicle URLs right away
 * ("best <category> in India 2026" and "top <category> buying guide"). The client then ingests them 2 at a time via /api/ingest.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const key = process.env.GEMINI_API_KEY;
    if (!key) return fail("GEMINI_API_KEY is not set, so discovery is unavailable", 500);
    const store = getStore();
    const { brands, publications } = await store.getSnapshot();
    const brand = brands.find((b) => b.id === id);
    if (!brand) return fail("Unknown brand", 404);

    const exclude = new Set(publications.filter((p) => p.brandId === id).map((p) => normalizeUrl(p.articleUrl)).filter((u): u is string => !!u));
    const { items, found } = await discoverCategoryUrls(brand, { apiKey: key, exclude, limit: 10 });
    return NextResponse.json({
      ok: true,
      urls: items,
      found,
      alreadyTracked: exclude.size,
      ...(items.length ? {} : { warning: "No new live listicle URLs were found this time. Try again later or paste URLs with Ingest." }),
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "Discovery failed";
    return fail(/timed out/i.test(m) ? `Search took too long. Try again. (${m})` : m, /timed out/i.test(m) ? 504 : 500);
  }
}
