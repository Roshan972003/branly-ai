"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { Brand, PersonaMode, Publication, ReplyThread } from "@/lib/types";
import { replyPresets } from "@/lib/reply";
import { cn } from "@/lib/utils";
import { Badge, Button, CopyButton, inputCls } from "../ui";
import { GmailButton } from "./GmailButton";

export type AnalyzeReply = (text: string, sender?: string) => Promise<{ thread: ReplyThread }>;

export function ReplyTab({ pub, brand, persona, onAnalyze, goTo }: { pub: Publication; brand: Brand; persona: PersonaMode; onAnalyze: AnalyzeReply; goTo: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const thread = (pub.replyThreads ?? []).find((t) => t.persona === persona) ?? (pub.replyThreads ?? [])[0];
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      await onAnalyze(text);
      setText("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const win = thread?.winProbability ?? 0;
  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-hairline bg-surface p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Paste the editor&apos;s reply</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {replyPresets(brand, pub).map((p) => (
            <button key={p.label} type="button" onClick={() => setText(p.text)} className="rounded-full border border-hairline px-2.5 py-1 text-[11px] font-medium text-ink2 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{p.label}</button>
          ))}
        </div>
        <textarea className={cn(inputCls, "mt-2 min-h-[120px] leading-relaxed")} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a reply from the editor, or pick a preset above" aria-label="Editor reply" />
        {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
        <Button variant="primary" size="sm" className="mt-2" onClick={run} disabled={busy || text.trim().length < 5}>
          {busy ? <><Loader2 className="size-3.5 animate-spin" />Analysing…</> : "Analyze Reply & Rewrite Sequence"}
        </Button>
      </section>

      {thread && (
        <>
          <section className="rounded-xl border border-hairline bg-surface p-3" aria-live="polite">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="blue">{thread.intent}</Badge>
              <Badge tone={thread.sentiment === "Positive" ? "emerald" : thread.sentiment === "Negative" ? "amber" : "neutral"}>{thread.sentiment}</Badge>
              {thread.routeShift && <Badge tone="indigo">Route → {thread.routeShift}</Badge>}
              <span className="ml-auto text-[10px] text-ink2">{thread.engine === "gemini" ? "Gemini analysis" : "Template analysis"}</span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline justify-between text-[11px] text-ink2"><span>Win probability</span><span className="num text-lg font-semibold tabular-nums text-ink">{win}%</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-tint"><div className={cn("h-full rounded-full", win >= 60 ? "bg-emerald-500" : win >= 35 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${win}%` }} /></div>
              <p className="mt-1 text-[12px] text-ink2">{thread.summary}</p>
            </div>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div><dt className="text-[10px] font-medium uppercase tracking-wide text-ink2">Decoded subtext</dt><dd>{thread.decodedIntent}</dd></div>
              <div>
                <dt className="text-[10px] font-medium uppercase tracking-wide text-ink2">Objection &amp; asset checklist</dt>
                <dd>{thread.hiddenObjections.length ? <ul className="mt-0.5 space-y-0.5">{thread.hiddenObjections.map((o) => <li key={o} className="flex gap-1.5"><CheckCircle2 className="mt-0.5 size-3 shrink-0 text-amber-600" />{o}</li>)}</ul> : "None found."}</dd>
              </div>
              <div><dt className="text-[10px] font-medium uppercase tracking-wide text-ink2">Recommended move</dt><dd className="font-medium">{thread.recommendedMove}</dd></div>
            </dl>
          </section>

          <section className="rounded-xl border border-hairline bg-surface p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">Tailored reply</h3>
              <div className="flex gap-2">
                <CopyButton text={thread.tailoredReply} label="Copy Reply" />
                <GmailButton pub={pub} subject={`Re: ${pub.articleTitle}`} body={thread.tailoredReply} stage={null} label="Open Reply in Gmail" />
              </div>
            </div>
            <pre className="whitespace-pre-wrap font-prose text-[13px] leading-relaxed">{thread.tailoredReply}</pre>
          </section>

          <p className="flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
            Day 4 &amp; Day 9 follow-up sequences automatically rewritten to match this reply.
            <button onClick={goTo} className="ml-auto font-semibold underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">Inspect in Follow-ups</button>
          </p>
        </>
      )}
    </div>
  );
}
