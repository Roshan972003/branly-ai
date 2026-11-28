import { GoogleGenAI } from "@/lib/pipeline/genai";
import { getStore } from "@/db/store";
import { FAST_MODEL } from "@/lib/pipeline/gemini";
import { cleanHistory, prepare, rateLimited, redact, screenInput, type Scope } from "@/lib/assistant";

export const maxDuration = 60;

const text = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/**
 * Streams a grounded answer. Two scopes: "branly" sees every brand, "brand" sees only the one brand it is given.
 * Input is screened before the model, the prompt carries strict rules, and output is redacted before it leaves the server.
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return text("You are sending messages very fast. Wait a moment and try again.", 429);
  let body: { scope?: string; brandId?: string; messages?: unknown };
  try { body = await req.json(); } catch { return text("Bad request.", 400); }
  const scope: Scope = body.scope === "brand" ? "brand" : "branly";
  const history = cleanHistory(body.messages);
  const last = history[history.length - 1];
  if (!last || last.role !== "user") return text("Ask a question to start.", 400);

  const screen = screenInput(last.text);
  if (!screen.ok) return text(screen.reply);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return text("The assistant is unavailable because GEMINI_API_KEY is not set.", 503);

  const { brands, publications } = await getStore().getSnapshot();
  const prep = prepare(scope, brands, publications, body.brandId);
  if (!prep) return text("Unknown brand.", 404);

  const contents = [...history.slice(0, -1), { role: "user" as const, text: screen.text }].map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] }));
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctl) {
      let pending = "";
      const flush = (final: boolean) => {
        const cut = final ? pending.length : Math.max(pending.lastIndexOf(" "), pending.lastIndexOf("\n")) + 1;
        if (cut <= 0) return;
        ctl.enqueue(enc.encode(redact(pending.slice(0, cut), prep.emails, prep.ids)));
        pending = pending.slice(cut);
      };
      try {
        const res = await new GoogleGenAI({ apiKey: key }).models.generateContentStream({
          model: FAST_MODEL,
          contents,
          config: { systemInstruction: prep.system, temperature: 0.2, maxOutputTokens: 2500, thinkingConfig: { thinkingBudget: 0 } },
        });
        for await (const chunk of res) {
          pending += chunk.text ?? "";
          flush(false);
        }
        flush(true);
      } catch {
        ctl.enqueue(enc.encode(pending ? "" : "I could not reach the AI service just now. Try again in a moment."));
      }
      ctl.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Assistant": encodeURIComponent(prep.label) } });
}
