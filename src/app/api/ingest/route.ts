import { z } from "zod";
import { getStore } from "@/db/store";
import { ingestUrl, type Step } from "@/lib/pipeline/run";

export const maxDuration = 300;
const schema = z.object({ urls: z.array(z.string()).min(1).max(15), brandId: z.string(), force: z.boolean().optional() });

/** Streams one NDJSON event per step: {url, step, message?, warnings?} and a final {done:true}. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Provide 1-15 URLs and a brandId" }, { status: 400 });

  const store = getStore();
  const { brands, publications } = await store.getSnapshot();
  const brand = brands.find((b) => b.id === parsed.data.brandId);
  if (!brand) return Response.json({ error: "Unknown brand" }, { status: 404 });

  const known = new Map(publications.filter((p) => p.brandId === brand.id).map((p) => [p.articleUrl, p]));
  const { force } = parsed.data;
  const queue = [...new Set(parsed.data.urls.map((u) => u.trim()).filter(Boolean))];
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      const worker = async () => {
        for (let url = queue.shift(); url; url = queue.shift()) {
          const emit = (step: Step, d?: object) => send({ url, step, ...d });
          try {
            const norm = new URL(url).toString();
            const existing = known.get(norm);
            if (existing && !force) { emit("cached", { message: "Already analysed, 0 tokens used" }); continue; }
            await ingestUrl(url, brand, store, emit, existing);
          } catch (e) {
            emit("error", { message: (e as Error).message });
          }
        }
      };
      await Promise.all([worker(), worker()]); // concurrency 2
      send({ done: true });
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
}
