"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Zap } from "lucide-react";
import type { Brand } from "@/lib/types";
import { ingestAll } from "@/lib/client-ingest";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { Badge, Button } from "./ui";

/** Highlights every occurrence of the brand name in the AI's answer. */
function Highlighted({ text, name }: { text: string; name: string }) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]");
  const parts = text.split(new RegExp(`(${esc})`, "gi"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded bg-emerald-500/25 px-0.5 font-semibold text-emerald-600">{p}</mark> : <span key={i}>{p}</span>))}</>;
}

/** Real measurement: asks Gemini + Google Search the tracked buyer question, then shows who it named and what it cited. */
export function LiveCheckCard({ brand, onRefresh }: { brand: Brand; onRefresh: () => Promise<void> }) {
  const live = brand.visibility?.live;
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [engine, setEngine] = useState<"gemini" | "perplexity">("gemini");
  const [hasPerp, setHasPerp] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/integrations/status").then((r) => r.json()).then((s: { perplexity?: boolean }) => live && setHasPerp(!!s.perplexity)).catch(() => {});
    return () => { live = false; };
  }, []);

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(`/api/brands/${brand.id}/ai-check?engine=${engine}`, { method: "POST" });
      const data = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (!data?.ok) throw new Error(data?.error ?? (res.status === 504 ? "The AI took too long. Try again." : `Check failed (${res.status})`));
      await onRefresh();
      notify("Live AI check complete");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const add = async (url: string) => {
    setAdding(url);
    try {
      await ingestAll(brand.id, [{ url, buyerPrompt: live?.question }], { chunk: 1 });
      await onRefresh();
      notify("Cited source added to the pipeline");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setAdding(null);
    }
  };

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-4" aria-label="Live AI answer check">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Ask AI right now</h2>
          <p className="mt-0.5 text-[12px] text-ink2">One real answer from {live?.engine ?? "Gemini with Google Search"}. A single sample, not a full study.</p>
        </div>
        <div className="flex items-center gap-2">
        {hasPerp && (
          <select aria-label="AI engine" value={engine} onChange={(e) => setEngine(e.target.value as "gemini" | "perplexity")} className="h-7 rounded-lg border border-hairline bg-surface px-2 text-xs">
            <option value="gemini">Gemini</option><option value="perplexity">Perplexity</option>
          </select>
        )}
        <Button variant="primary" size="sm" onClick={run} disabled={busy}>
          {busy ? <><Loader2 className="size-3.5 animate-spin" />Asking…</> : <><Zap className="size-3.5" />{live ? "Run again" : "Run live check"}</>}
        </Button>
        </div>
      </div>
      {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}
      {live && (
        <div className="mt-3 space-y-3">
          <p className="text-[13px] font-medium">“{live.question}”</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={live.mentioned ? "emerald" : "amber"}>{live.mentioned ? `${brand.name} named · #${live.position} of ${live.brandsNamed.length}` : `${brand.name} not named`}</Badge>
            {live.brandsNamed.map((n) => <Badge key={n} tone={n === brand.name ? "emerald" : "neutral"}>{n}</Badge>)}
            <span className="ml-auto text-[10px] text-ink2">{new Date(live.checkedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
          </div>
          <p className="whitespace-pre-wrap rounded-xl bg-tint p-3 font-prose text-[13px] leading-relaxed"><Highlighted text={live.answer} name={brand.name} /></p>
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-ink2">Sources the answer cited ({live.sources.length})</p>
            {live.sources.length ? (
              <ul className="divide-y divide-hairline rounded-xl border border-hairline">
                {live.sources.map((s) => (
                  <li key={s.url} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                    <a href={s.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-brand hover:underline" title={s.url}>{s.title}</a>
                    <span className="hidden shrink-0 text-ink2 sm:inline">{s.domain}</span>
                    {s.tracked ? <Badge tone="emerald">Tracked</Badge> : (
                      <button onClick={() => void add(s.url)} disabled={!!adding} aria-label={`Add ${s.domain} to the pipeline`} className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-hairline px-2 text-[11px] font-medium hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:opacity-50")}>
                        {adding === s.url ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}Add to pipeline
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p className="text-[12px] text-ink2">The answer did not expose any sources.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
