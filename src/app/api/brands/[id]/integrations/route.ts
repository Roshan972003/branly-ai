import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { safeWebhookUrl } from "@/lib/notify-server";
import { INTEGRATION_EVENTS } from "@/lib/types";

const body = z.object({
  webhookUrl: z.string().trim().max(500).optional().default(""),
  format: z.enum(["slack", "json"]).default("slack"),
  events: z.array(z.enum(INTEGRATION_EVENTS)).default([...INTEGRATION_EVENTS]),
});

/** Saves where a brand's event notifications go. An empty URL turns notifications off. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid settings" }, { status: 400 });
  const { webhookUrl, format, events } = parsed.data;
  if (webhookUrl && !safeWebhookUrl(webhookUrl)) return NextResponse.json({ ok: false, error: "The webhook must be a public https URL" }, { status: 400 });
  try {
    await getStore().setIntegrations(id, webhookUrl ? { webhookUrl, format, events } : null);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 404 });
  }
}
