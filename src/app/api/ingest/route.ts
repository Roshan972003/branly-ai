import { after } from "next/server";
import { z } from "zod";
import { sendEvent } from "@/lib/notify-server";
import { getStore } from "@/db/store";
import { ingestBatch } from "@/lib/pipeline/batch";

export const maxDuration = 60;

const item = z.object({
  url: z.string(),
  buyerPrompt: z.string().max(300).optional(),
  competitorsCited: z.array(z.string()).max(20).optional(),
  engines: z.array(z.string()).max(10).optional(),
  citationShare: z.number().min(0).max(1).optional(),
});
const schema = z.object({
  urls: z.array(z.string()).max(50).optional(),
  items: z.array(item).max(50).optional(),
  brandId: z.string(),
  force: z.boolean().optional(),
});

/** Streams NDJSON per URL ({url, step}), {progress:{processed,total}}, and a final {done:true, remaining:[…]}. */
export async function POST(req: Request) {
  const started = Date.now();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  const list = parsed.success ? [...(parsed.data.items ?? []), ...(parsed.data.urls ?? []).map((url) => ({ url }))] : [];
  if (!parsed.success || !list.length) return Response.json({ error: "Provide 1-50 URLs (or items) and a brandId" }, { status: 400 });

  const store = getStore();
  const { brands, publications } = await store.getSnapshot();
  const brand = brands.find((b) => b.id === parsed.data.brandId);
  if (!brand) return Response.json({ error: "Unknown brand" }, { status: 404 });

  const seen = new Set<string>();
  const batch = list.map((i) => ({ ...i, url: i.url.trim() })).filter((i) => /^https?:\/\//i.test(i.url) && !seen.has(i.url) && seen.add(i.url));
  const known = new Map(publications.filter((p) => p.brandId === brand.id).map((p) => [p.articleUrl, p]));
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        let saved = 0, failed = 0;
        const counting = (o: object) => { const e = o as { step?: string; url?: string }; if (e.url && e.step === "saved") saved++; if (e.url && e.step === "error") failed++; send(o); };
        const { remaining } = await ingestBatch(batch, brand, store, counting, { concurrency: 4, deadline: started + 45_000, force: parsed.data.force, known });
        send({ done: true, remaining });
        if (saved) after(() => sendEvent(brand, "batch_done", { title: `${saved} article${saved > 1 ? "s" : ""} analysed`, text: `${brand.name}: ${saved} saved${failed ? `, ${failed} failed` : ""}.`, fields: { Saved: String(saved), Failed: String(failed) } }));
      } catch (e) {
        send({ done: true, remaining: [], fatal: (e as Error).message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
}
