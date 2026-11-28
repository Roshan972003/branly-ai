import { after, NextResponse } from "next/server";
import { safeWebhookUrl, sendEvent } from "@/lib/notify-server";
import { priority, ROUTE_LABEL } from "@/lib/plain";
import { z } from "zod";
import { getStore } from "@/db/store";
import { publicationFromUrl } from "@/lib/ingest";
import { ingestBatch, type BatchItem } from "@/lib/pipeline/batch";
import { normalizeUrl } from "@/lib/pipeline/harvest";
import { researchBrand } from "@/lib/pipeline/research";
import type { Visibility } from "@/lib/types";

export const maxDuration = 300;

const payload = z.object({
  brandName: z.string().trim().min(2).max(80),
  brandDomain: z.string().trim().min(3).max(120),
  trackedPrompt: z.string().trim().min(3).max(300).optional(),
  callbackUrl: z.string().trim().url().max(500).optional(),
  aiEngines: z.array(z.string().trim().min(1)).max(10).optional(),
  citedGaps: z.array(z.object({ url: z.string().url(), competitorsCited: z.array(z.string()).max(20).optional(), citationShare: z.number().min(0).max(1).optional() })).min(1).max(100),
});

const bare = (d: string) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

function authorised(req: Request) {
  const key = process.env.BRANLY_SYNC_KEY;
  if (!key) return true; // open until a key is configured
  const h = req.headers.get("x-branly-key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return h === key;
}

/** Contract and health check for integrators. */
export async function GET() {
  return NextResponse.json({
    endpoint: "POST /api/integrations/branly-sync",
    auth: process.env.BRANLY_SYNC_KEY ? "Required: header x-branly-key or Authorization: Bearer <key>" : "Open (set BRANLY_SYNC_KEY to require a key)",
    query: { dryRun: "1 validates the payload and reports what would happen without writing", wait: "1 ingests inline (up to ~4 minutes) instead of returning 202 and finishing in the background" },
    payload: { brandName: "string", brandDomain: "string", trackedPrompt: "string?", aiEngines: "string[]?", citedGaps: [{ url: "https://…", competitorsCited: "string[]?", citationShare: "0-1?" }] },
    limits: { citedGaps: 100 },
  });
}

/** Branly Visibility Tracker webhook: upserts the brand, creates a publication per cited gap, then analyses them (contacts, route, pitches). */
export async function POST(req: Request) {
  const started = Date.now();
  if (!authorised(req)) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const parsed = payload.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
  const p = parsed.data;
  const q = new URL(req.url).searchParams;
  const domain = bare(p.brandDomain);

  const store = getStore();
  const snap = await store.getSnapshot();
  let brand = snap.brands.find((b) => bare(b.domain) === domain);
  const known = new Set(snap.publications.filter((x) => x.brandId === brand?.id).map((x) => normalizeUrl(x.articleUrl)));
  const fresh = p.citedGaps.map((g) => ({ ...g, norm: normalizeUrl(g.url) })).filter((g): g is typeof g & { norm: string } => !!g.norm);
  const accepted = [...new Map(fresh.filter((g) => !known.has(g.norm)).map((g) => [g.norm, g])).values()];
  const skipped = fresh.length - accepted.length;

  if (q.get("dryRun") === "1") {
    return NextResponse.json({ ok: true, dryRun: true, brandExists: !!brand, brandCreated: !brand, accepted: accepted.length, skippedExisting: skipped, invalidUrls: p.citedGaps.length - fresh.length });
  }

  let created = false;
  if (!brand) {
    const key = process.env.GEMINI_API_KEY;
    let facts: Awaited<ReturnType<typeof researchBrand>> | null = null;
    try { facts = key ? await researchBrand(p.brandName, key) : null; } catch { facts = null; }
    brand = await store.addBrand(facts ? { ...facts, domain } : { name: p.brandName, domain, category: "Imported from Branly", competitors: [...new Set(p.citedGaps.flatMap((g) => g.competitorsCited ?? []))].slice(0, 5), valueProps: [], voiceGuide: "Branly House Style: Plain language, short sentences, signal over noise." });
    created = true;
  }
  if (p.trackedPrompt || p.aiEngines?.length) {
    const cur: Visibility = brand.visibility ?? { question: p.trackedPrompt ?? "", diagnosis: "Missing from answer", visibilityPct: 0, leader: "", leaderPct: 0, avgRank: 0, sentiment: 0, shares: [] };
    await store.setVisibility(brand.id, { ...cur, question: p.trackedPrompt ?? cur.question, engines: p.aiEngines ?? cur.engines });
  }

  const target = brand;
  const items: (BatchItem & { existing: NonNullable<BatchItem["existing"]> })[] = [];
  for (const g of accepted) {
    const stub = publicationFromUrl(g.norm, target);
    if (!stub) continue;
    stub.articleAnatomy.citation = { prompt: p.trackedPrompt, engines: p.aiEngines, competitors: g.competitorsCited, share: g.citationShare };
    stub.competitorsMentioned = [...new Set(g.competitorsCited ?? [])];
    await store.addPublication(stub);
    items.push({ url: stub.articleUrl, existing: stub, buyerPrompt: p.trackedPrompt, engines: p.aiEngines, competitorsCited: g.competitorsCited, citationShare: g.citationShare });
  }

  if (p.callbackUrl && !safeWebhookUrl(p.callbackUrl)) return NextResponse.json({ error: "callbackUrl must be a public https URL" }, { status: 400 });
  const run = async () => {
    const r = await ingestBatch(items, target, store, () => {}, { concurrency: 4, deadline: started + 270_000 });
    // Tell the caller (Branly) what was found, and notify the brand's own webhook.
    const ids = new Set(items.map((i) => i.existing.id));
    const { publications } = await store.getSnapshot();
    const results = publications.filter((x) => ids.has(x.id)).map((x) => ({
      publicationId: x.id, url: x.articleUrl, title: x.articleTitle, region: x.region, brandMentioned: x.brandMentioned,
      plan: ROUTE_LABEL[x.routeType], priority: priority(x).label, priorityScore: priority(x).score,
      contacts: x.contacts.filter((c) => !/^unresolved/i.test(c.fullName)).map((c) => ({ name: c.fullName, role: c.roleCategory, email: c.email, verification: c.verificationStatus, source: c.provenanceUrl })),
    }));
    const cb = p.callbackUrl && safeWebhookUrl(p.callbackUrl);
    if (cb) await fetch(cb, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "BranlyAI-Callback/1.0" }, body: JSON.stringify({ event: "analysis_complete", brandId: target.id, brandName: target.name, analysed: r.processed, pending: r.remaining.length, results }), signal: AbortSignal.timeout(8_000), redirect: "error" }).catch(() => {});
    await sendEvent(target, "batch_done", { title: `${r.processed} article${r.processed === 1 ? "" : "s"} analysed from Branly`, text: `${target.name}: Branly sync finished.`, fields: { Analysed: String(r.processed), Pending: String(r.remaining.length) } });
    return r;
  };
  const base = { ok: true, brandId: target.id, brandName: target.name, brandCreated: created, accepted: items.length, skippedExisting: skipped, publicationIds: items.map((i) => i.existing.id) };
  if (q.get("wait") === "1") {
    const r = await run();
    return NextResponse.json({ ...base, mode: "sync", analysed: r.processed, pending: r.remaining.length });
  }
  after(run);
  return NextResponse.json({ ...base, mode: "async", note: "Publications were created with template drafts and are being analysed in the background. Read /api/snapshot for results." }, { status: 202 });
}
