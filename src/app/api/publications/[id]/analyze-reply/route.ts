import { GoogleGenAI } from "@/lib/pipeline/genai";
import { after, NextResponse } from "next/server";
import { sendEvent } from "@/lib/notify-server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { heuristicReply, INTENT_STATUS } from "@/lib/reply";
import { withTimeout } from "@/lib/pipeline/gemini";
import { PERSONAS, REPLY_INTENTS, ROUTES, type ReplyThread } from "@/lib/types";

export const maxDuration = 60;

const body = z.object({ replyText: z.string().trim().min(5).max(6000), senderName: z.string().trim().max(80).optional(), persona: z.enum(PERSONAS) });
const out = z.object({
  intent: z.enum(REPLY_INTENTS),
  sentiment: z.enum(["Positive", "Neutral", "Negative"]),
  winProbability: z.number().min(0).max(100),
  summary: z.string(),
  decodedIntent: z.string(),
  hiddenObjections: z.array(z.string()).max(6),
  recommendedMove: z.string(),
  routeShift: z.enum(ROUTES).nullable(),
  tailoredReply: z.string(),
  updatedFollowUp1: z.string(),
  updatedFollowUp2: z.string(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Paste the reply text (5-6000 characters) and choose a persona" }, { status: 400 });
  const { replyText, persona } = parsed.data;

  const store = getStore();
  const { brands, publications } = await store.getSnapshot();
  const pub = publications.find((p) => p.id === id);
  const brand = brands.find((b) => b.id === pub?.brandId);
  if (!pub || !brand) return NextResponse.json({ error: "Publication not found" }, { status: 404 });
  const sender = parsed.data.senderName || pub.contacts.find((c) => !/^unresolved/i.test(c.fullName))?.fullName || "Editor";

  let analysis: Omit<ReplyThread, "id" | "receivedAt" | "rawReply" | "persona" | "senderName">;
  const key = process.env.GEMINI_API_KEY;
  try {
    if (!key) throw new Error("no key");
    const agency = persona === "branly_agency";
    const prompt = [
      "You analyse an editor's reply to a brand-listing outreach email and rewrite the rest of the email sequence.",
      `BRAND: ${brand.name} (${brand.domain}), ${brand.category}. Proof points (the only facts you may state): ${brand.valueProps.join(" | ")}.`,
      `VOICE: ${brand.voiceGuide} Signal Over Noise: plain language, short sentences, hard numbers, zero hype, no invented facts, prices, quotes or URLs.`,
      `PUBLICATION: ${pub.name}, article "${pub.articleTitle}". Entry route: ${pub.routeType}. Listing criteria: ${pub.listingCriteria.join("; ")}. Format: ${pub.articleAnatomy.formatStyle}, about ${pub.articleAnatomy.wordCountAvg} words per entry. Competitors listed: ${pub.competitorsMentioned.join(", ") || "none"}.`,
      `PERSONA: ${agency ? "Branly AI desk, an AI-visibility analyst writing on behalf of the brand" : "the brand's founder writing directly"}. Sign emails with "[Your name]". Never state sizes, stock levels, dispatch dates, prices or any fact that is not in the proof points. If the editor asks for one, ask them to confirm or say you will confirm.`,
      `REPLY FROM ${sender}:\n"""${replyText}"""`,
      `Return JSON. intent: one of ${REPLY_INTENTS.join(" | ")}. sentiment and winProbability (0-100). summary: one sentence of rationale. decodedIntent: what the editor means beneath polite wording. hiddenObjections: specific friction points or missing assets. recommendedMove: one concrete operational step. routeShift: the new entry route if it changed (${ROUTES.join(" | ")}), else null. tailoredReply: a ready-to-send reply that answers every question in the reply and embeds proof points. updatedFollowUp1: a short nudge sent about 3 days later, specific to this thread (never a generic bump). updatedFollowUp2: a short closing note about 7 days later, specific to this thread.`,
    ].join("\n\n");
    const res = await withTimeout(
      new GoogleGenAI({ apiKey: key }).models.generateContent({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash", contents: prompt, config: { responseMimeType: "application/json", responseJsonSchema: z.toJSONSchema(out), temperature: 0.4 } }),
      45_000,
      "Reply analysis",
    );
    analysis = { ...out.parse(JSON.parse(res.text ?? "")), engine: "gemini" };
  } catch {
    analysis = heuristicReply(brand, pub, replyText, sender, persona);
  }

  const thread: ReplyThread = { id: `rt_${Date.now().toString(36)}`, receivedAt: new Date().toISOString(), senderName: sender, rawReply: replyText, persona, ...analysis };
  const asset = pub.assets[persona];
  const subj = (n: number) => (asset ? `${n === 4 ? asset.followUpDay4Subject : asset.followUpDay9Subject}` : `Following up: ${brand.name}`);
  const status = INTENT_STATUS[thread.intent];
  const route = thread.routeShift && thread.routeShift !== pub.routeType ? thread.routeShift : null;
  await store.applyReply(id, thread, status, route, {
    followUpDay4Subject: subj(4), followUpDay4Body: thread.updatedFollowUp1,
    followUpDay9Subject: subj(9), followUpDay9Body: thread.updatedFollowUp2,
  });
  after(() => sendEvent(brand, "reply", { title: `Reply from ${pub.name}: ${thread.intent}`, text: thread.summary, fields: { "Win probability": `${thread.winProbability}%`, "Next move": thread.recommendedMove, Status: status }, url: pub.articleUrl }));
  return NextResponse.json({ thread, status, route });
}
