"use client";

import { useEffect, useState } from "react";
import { Bell, CalendarDays, Check, Code2, Cpu, ExternalLink, X } from "lucide-react";
import { INTEGRATION_EVENTS, type Brand, type PersonaMode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, CopyButton, Modal, inputCls } from "./ui";

const EVENT_LABEL: Record<(typeof INTEGRATION_EVENTS)[number], string> = {
  listed: "An article lists the brand",
  reply: "An editor reply is analysed",
  batch_done: "A batch of articles finishes",
};
type Status = { gemini: boolean; perplexity: boolean; hunter: boolean; jina: boolean; database: boolean; branlySyncKeyRequired: boolean };

const Section = ({ icon: Icon, title, children }: { icon: typeof Bell; title: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-hairline p-4">
    <h3 className="flex items-center gap-2 text-[13px] font-semibold"><Icon className="size-4 text-brand" />{title}</h3>
    <div className="mt-3 space-y-2.5">{children}</div>
  </section>
);

/** One place to connect the tool to the rest of the team's stack. */
export function IntegrationsModal({ brand, persona, onClose, onSaved, onApi }: { brand: Brand; persona: PersonaMode; onClose: () => void; onSaved: () => Promise<void>; onApi: () => void }) {
  const cfg = brand.integrations;
  const [url, setUrl] = useState(cfg?.webhookUrl ?? "");
  const [format, setFormat] = useState<"slack" | "json">(cfg?.format ?? "slack");
  const [events, setEvents] = useState<string[]>(cfg?.events ?? [...INTEGRATION_EVENTS]);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const cal = `${origin}/api/calendar?brandId=${brand.id}&persona=${persona}`;

  useEffect(() => {
    let live = true;
    fetch("/api/integrations/status").then((r) => r.json()).then((s) => live && setStatus(s)).catch(() => {});
    return () => { live = false; };
  }, []);

  const save = async () => {
    setBusy("save");
    setMsg(null);
    try {
      const r = await fetch(`/api/brands/${brand.id}/integrations`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ webhookUrl: url, format, events }) });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error ?? "Could not save");
      await onSaved();
      setMsg({ ok: true, text: url ? "Saved. Notifications are on." : "Notifications turned off." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };
  const test = async () => {
    setBusy("test");
    setMsg(null);
    try {
      const r = await fetch(`/api/brands/${brand.id}/integrations/test`, { method: "POST" });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; status?: number };
      setMsg(d.ok ? { ok: true, text: `Delivered (the endpoint answered ${d.status}). Check your channel.` } : { ok: false, text: d.error === "No webhook set" ? "Save a webhook URL first." : `Not delivered: ${d.error ?? "unknown error"}` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };
  const chip = (ok: boolean | undefined, label: string, hint?: string) => (
    <span key={label} title={hint} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium", ok ? "border-emerald-500/40 bg-emerald-50 text-emerald-700" : "border-hairline text-ink2")}>
      {ok ? <Check className="size-3" /> : <X className="size-3" />}{label}
    </span>
  );

  return (
    <Modal wide title="Integrations" subtitle={`Connect ${brand.name} to the rest of your tools.`} onClose={onClose}>
      <div className="space-y-4">
        <Section icon={Bell} title="Notifications: Slack, Teams, Zapier, Make or any webhook">
          <p className="text-[12px] text-ink2">Get a message when something important happens. Paste an incoming-webhook URL. Slack and Teams accept the default format; pick JSON for Zapier, Make, n8n or your own system.</p>
          <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.slack.com/services/…" aria-label="Webhook URL" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <label className="flex items-center gap-1.5 text-[12px]">Format
              <select value={format} onChange={(e) => setFormat(e.target.value as "slack" | "json")} className={cn(inputCls, "w-auto py-1")}><option value="slack">Slack / Teams</option><option value="json">Generic JSON</option></select>
            </label>
            {INTEGRATION_EVENTS.map((e) => (
              <label key={e} className="flex items-center gap-1.5 text-[12px]"><input type="checkbox" checked={events.includes(e)} onChange={(x) => setEvents((cur) => (x.target.checked ? [...cur, e] : cur.filter((y) => y !== e)))} />{EVENT_LABEL[e]}</label>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={save} disabled={busy !== null}>{busy === "save" ? "Saving…" : "Save"}</Button>
            <Button size="sm" onClick={test} disabled={busy !== null || !cfg?.webhookUrl}>{busy === "test" ? "Sending…" : "Send a test"}</Button>
            {!cfg?.webhookUrl && <span className="text-[11px] text-ink2">Save first, then test.</span>}
          </div>
          {msg && <p role="status" className={cn("rounded-lg px-3 py-2 text-xs", msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{msg.text}</p>}
          <p className="text-[10px] text-ink2">Only public https addresses are accepted. Messages contain article names and summaries, never contact emails.</p>
        </Section>

        <Section icon={CalendarDays} title="Calendar: follow-ups in Google, Outlook or Apple Calendar">
          <p className="text-[12px] text-ink2">A live calendar feed. Day 4 and Day 9 follow-ups and the next first pitches appear on their due dates. In Google Calendar choose “Other calendars → From URL” and paste this.</p>
          <div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-lg bg-tint px-3 py-2 font-mono text-[11px]">{cal}</code><CopyButton text={cal} /></div>
          <a href={cal} download className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline">Download a one-off .ics file <ExternalLink className="size-3" /></a>
        </Section>

        <Section icon={Code2} title="Branly and your own systems">
          <p className="text-[12px] text-ink2">Push Branly tracker data in with the webhook. Add <code>callbackUrl</code> to the payload and Branly gets the analysed results back when they are ready. An OpenAPI file describes every endpoint for Postman, Zapier or code generators.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={onApi}>Branly webhook & sample payload</Button>
            <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="inline-flex h-7 items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-medium hover:bg-raised">OpenAPI spec <ExternalLink className="size-3" /></a>
          </div>
        </Section>

        <Section icon={Cpu} title="AI engines and data sources">
          <div className="flex flex-wrap gap-1.5">
            {chip(status?.gemini, "Gemini + Google Search", "Research, pitches, live check")}
            {chip(status?.perplexity, "Perplexity live check", status?.perplexity ? "Enabled" : "Add PERPLEXITY_API_KEY on the server to enable")}
            {chip(status?.hunter, "Hunter public emails", "Add HUNTER_API_KEY to enable")}
            {chip(status?.jina, "Jina page reader")}
            {chip(status?.database, "Neon database")}
          </div>
          {status && !status.perplexity && <p className="text-[11px] text-ink2">Perplexity is optional. Set <code>PERPLEXITY_API_KEY</code> on the server and a second engine appears in “Ask AI right now”.</p>}
        </Section>
      </div>
    </Modal>
  );
}
