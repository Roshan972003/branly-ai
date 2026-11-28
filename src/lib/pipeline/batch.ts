import type { Store } from "@/db/store";
import type { Brand, Publication } from "@/lib/types";
import type { DomainCache } from "./contacts";
import { ingestUrl, type IngestMeta, type Step } from "./run";

export interface BatchItem extends IngestMeta { url: string; existing?: Publication }

const rootOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join("."); } catch { return u; } };

/**
 * Ingests many URLs with page-level work running concurrently (default 4) and domain-level lookups
 * (masthead, Hunter, grounded search) done once per publication. Stops starting new URLs after `deadline`
 * and returns what is left, so callers can continue in another request.
 */
export async function ingestBatch(
  items: BatchItem[],
  brand: Brand,
  store: Store,
  send: (o: object) => void,
  opts: { concurrency?: number; deadline?: number; force?: boolean; known?: Map<string, Publication> } = {},
): Promise<{ processed: number; remaining: BatchItem[] }> {
  const cache: DomainCache = new Map();
  const queue = [...items].sort((a, b) => rootOf(a.url).localeCompare(rootOf(b.url)));
  const total = queue.length;
  let processed = 0;
  const done = () => { processed++; send({ progress: { processed, total } }); };

  const worker = async () => {
    for (let it = queue.shift(); it; it = queue.shift()) {
      if (opts.deadline && Date.now() > opts.deadline) { queue.unshift(it); return; }
      const emit = (step: Step, d?: object) => send({ url: it!.url, step, ...d });
      try {
        const existing = it.existing ?? opts.known?.get(new URL(it.url).toString());
        if (existing && !opts.force && !it.existing) { emit("cached", { message: "Already analysed, 0 tokens used" }); done(); continue; }
        await ingestUrl(it.url, brand, store, emit, existing, { cache, meta: it });
      } catch (e) {
        const cause = (e as { cause?: { message?: string } }).cause?.message;
        emit("error", { message: `${(e as Error).message.slice(0, 160)}${cause ? ` | ${cause}` : ""}` });
      }
      done();
    }
  };
  await Promise.all(Array.from({ length: Math.min(opts.concurrency ?? 4, Math.max(total, 1)) }, worker));
  return { processed, remaining: queue };
}
