import type { Brand } from "./types";
import type { INTEGRATION_EVENTS } from "./types";

export type EventName = (typeof INTEGRATION_EVENTS)[number];
export interface EventPayload { title: string; text: string; fields?: Record<string, string>; url?: string }

/** Only public HTTPS endpoints. Blocks localhost and private networks so a webhook cannot be used to probe internal services. */
export function safeWebhookUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === "::1" || h.startsWith("[")) return null;
    return u;
  } catch {
    return null;
  }
}

/** Slack-compatible message (also accepted by Microsoft Teams and many automation tools that read `text`). */
export function slackBody(brand: Brand, e: EventPayload) {
  const fields = Object.entries(e.fields ?? {}).map(([k, v]) => ({ type: "mrkdwn", text: `*${k}*\n${v}` }));
  return {
    text: `${brand.name}: ${e.title}`,
    blocks: [
      { type: "section", text: { type: "mrkdwn", text: `*${e.title}*\n${e.text}${e.url ? `\n<${e.url}|Open>` : ""}` } },
      ...(fields.length ? [{ type: "section", fields }] : []),
      { type: "context", elements: [{ type: "mrkdwn", text: `Branly AI · ${brand.name}` }] },
    ],
  };
}

export function jsonBody(brand: Brand, event: string, e: EventPayload) {
  return { event, sentAt: new Date().toISOString(), brand: { id: brand.id, name: brand.name, domain: brand.domain }, title: e.title, text: e.text, fields: e.fields ?? {}, url: e.url ?? null };
}

/** Posts an event to the brand's webhook, if one is set and subscribed. Never throws; returns what happened. */
export async function sendEvent(brand: Brand, event: EventName | "test", e: EventPayload): Promise<{ ok: boolean; status?: number; error?: string }> {
  const cfg = brand.integrations;
  if (!cfg?.webhookUrl) return { ok: false, error: "No webhook set" };
  if (event !== "test" && cfg.events && !cfg.events.includes(event)) return { ok: false, error: "Not subscribed" };
  const url = safeWebhookUrl(cfg.webhookUrl);
  if (!url) return { ok: false, error: "Webhook must be a public https URL" };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "BranlyAI-Webhook/1.0" },
      body: JSON.stringify(cfg.format === "json" ? jsonBody(brand, event, e) : slackBody(brand, e)),
      signal: AbortSignal.timeout(6_000),
      redirect: "error",
    });
    return { ok: res.ok, status: res.status, ...(res.ok ? {} : { error: `Endpoint answered ${res.status}` }) };
  } catch (err) {
    return { ok: false, error: (err as Error).message.slice(0, 120) };
  }
}
