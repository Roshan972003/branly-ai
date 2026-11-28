import { GoogleGenAI as Real } from "@google/genai";

/** Primary key first, then the backups (GEMINI_API_KEY_2, _3, _4). */
export const geminiKeys = () => [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_3, process.env.GEMINI_API_KEY_4].filter((k): k is string => !!k);

const RETRY = /429|401|403|quota|RESOURCE_EXHAUSTED|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED|rate limit/i;
const cooling = new Map<string, number>();

/** Runs the call with each key in turn when one is out of quota or rejected. A failed key rests for a minute so later calls skip it. */
async function across<T>(fn: (ai: Real) => Promise<T>): Promise<T> {
  const now = Date.now();
  const keys = geminiKeys();
  const order = [...keys.filter((k) => (cooling.get(k) ?? 0) <= now), ...keys.filter((k) => (cooling.get(k) ?? 0) > now)];
  if (!order.length) throw new Error("GEMINI_API_KEY is not set");
  let last: unknown;
  for (const k of order) {
    try {
      return await fn(new Real({ apiKey: k }));
    } catch (e) {
      last = e;
      if (!RETRY.test(String((e as Error)?.message ?? e))) throw e;
      cooling.set(k, Date.now() + 60_000);
    }
  }
  throw last;
}

/** Drop-in for GoogleGenAI that falls back across keys. Callers keep passing a key; it is ignored in favour of the key list. */
export class GoogleGenAI {
  constructor(_opts?: unknown) {}
  models = {
    generateContent: (p: Parameters<Real["models"]["generateContent"]>[0]) => across((ai) => ai.models.generateContent(p)),
    generateContentStream: (p: Parameters<Real["models"]["generateContentStream"]>[0]) => across((ai) => ai.models.generateContentStream(p)),
  };
}
