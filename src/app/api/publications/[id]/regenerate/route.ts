import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { ANGLES, generateAsset } from "@/lib/copy";
import { generate } from "@/lib/pipeline/gemini";
import { PERSONAS, type OutreachAsset } from "@/lib/types";

const bodySchema = z.object({ personaMode: z.enum(PERSONAS), angle: z.number().int().min(0).default(0), note: z.string().max(500).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { personaMode, angle, note } = parsed.data;

  const store = getStore();
  const { brands, publications } = await store.getSnapshot();
  const pub = publications.find((p) => p.id === id);
  const brand = brands.find((b) => b.id === pub?.brandId);
  if (!pub || !brand) return NextResponse.json({ error: "Publication not found" }, { status: 404 });

  const saved: Partial<Record<(typeof PERSONAS)[number], OutreachAsset>> = {};
  let engine: "gemini" | "template" = "template";
  try {
    // One Gemini call rewrites both personas from the stored analysis; no re-scrape.
    const g = await generate({
      brand, contacts: pub.contacts, sourceUrl: pub.articleUrl, publicationName: pub.name,
      competitorsMentioned: pub.competitorsMentioned, note,
      known: { routeType: pub.routeType, listingCriteria: pub.listingCriteria, articleAnatomy: pub.articleAnatomy },
    });
    for (const p of PERSONAS) saved[p] = await store.saveAsset(id, p, g.assets[p]);
    engine = "gemini";
  } catch (e) {
    if (note || process.env.GEMINI_API_KEY) console.warn("regenerate: falling back to template:", (e as Error).message);
    for (const p of PERSONAS) saved[p] = await store.saveAsset(id, p, generateAsset(brand, pub, p, angle));
  }
  return NextResponse.json({ asset: saved[personaMode], assets: saved, engine, angle: ANGLES[angle % ANGLES.length] });
}
