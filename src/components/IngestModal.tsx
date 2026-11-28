"use client";

import { useRef, useState } from "react";
import { AlertTriangle, FileUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { ingestAll, itemsFromCsv, type IngestItem } from "@/lib/client-ingest";
import { Button, Modal, inputCls } from "./ui";

const SAMPLE = [
  "https://www.gqindia.com/content/best-running-shoes-for-men",
  "https://www.mensxp.com/fashion/shoes/179708-must-have-stylish-sneakers-that-go-with-every-outfit.html",
  "https://www.gearpatrol.com/fitness/a406875/best-running-shoes/",
].join("\n");
const MAX = 50;
const hostOf = (u: string) => { try { return new URL(u).hostname; } catch { return u; } };

export function IngestModal({ brandId, onClose, onDone, title = "Ingest Cited URLs" }: { brandId: string; onClose: () => void; onDone: () => Promise<void>; title?: string }) {
  const [text, setText] = useState("");
  const [csvItems, setCsvItems] = useState<IngestItem[]>([]);
  const [csvName, setCsvName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [force, setForce] = useState(false);
  const [drag, setDrag] = useState(false);
  const [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const [counts, setCounts] = useState({ saved: 0, cached: 0, error: 0 });
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const typed = [...new Set(text.split(/\s+/).filter(Boolean))];
  const merged = new Map<string, IngestItem>();
  for (const i of csvItems) merged.set(i.url, i);
  for (const u of typed) if (!merged.has(u)) merged.set(u, { url: u });
  const items = [...merged.values()];
  const tooMany = items.length > MAX;

  const loadFile = async (f?: File | null) => {
    if (!f) return;
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") { setErr("Drop a .csv export (columns: url, buyer_prompt, competitors_cited, ai_engine)."); return; }
    const parsed = itemsFromCsv(await f.text());
    if (!parsed.length) { setErr("No URLs found. The CSV needs a header row with a url column."); return; }
    setErr(null);
    setCsvItems(parsed);
    setCsvName(f.name);
  };

  const submit = async () => {
    setBusy(true);
    setErr(null);
    setFinished(false);
    setCounts({ saved: 0, cached: 0, error: 0 });
    setErrors([]);
    setWarnings([]);
    try {
      const r = await ingestAll(brandId, items, {
        force,
        onProgress: (done, total) => setProg({ done, total }),
        onEvent: (ev) => {
          if (!ev.url) return;
          if (ev.step === "saved") setCounts((c) => ({ ...c, saved: c.saved + 1 }));
          else if (ev.step === "cached") setCounts((c) => ({ ...c, cached: c.cached + 1 }));
          else if (ev.step === "error") { setCounts((c) => ({ ...c, error: c.error + 1 })); setErrors((e) => [...e, `${hostOf(ev.url!)}: ${ev.message}`]); }
        },
      });
      setWarnings(r.warnings);
      setFinished(true);
      await onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pct = prog && prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
  return (
    <Modal wide title={title} subtitle={`Paste up to ${MAX} third-party article URLs, or drop a Branly tracker .csv export.`} onClose={busy ? () => {} : onClose}>
      {!busy && !finished && (
        <>
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); void loadFile(e.dataTransfer.files[0]); }}
            className={cn("rounded-xl border border-dashed p-1 transition-colors", drag ? "border-brand bg-tint" : "border-hairline")}
          >
            <textarea className={cn(inputCls, "min-h-[130px] border-0 font-mono text-xs")} placeholder={"https://www.example.com/best-running-shoes\n…or drag a .csv here"} value={text} onChange={(e) => setText(e.target.value)} aria-label="Cited URLs" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink2">
            <div className="flex items-center gap-3">
              <button className="font-medium text-brand hover:underline" onClick={() => setText(SAMPLE)}>Load Sample Brand URLs</button>
              <button className="inline-flex items-center gap-1 font-medium text-brand hover:underline" onClick={() => file.current?.click()}><FileUp className="size-3" />Upload CSV</button>
              <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { void loadFile(e.target.files?.[0]); e.target.value = ""; }} aria-label="Upload CSV" />
            </div>
            <span className={cn("num tabular-nums", tooMany && "text-red-600")}>{items.length}/{MAX}</span>
          </div>
          {csvName && (
            <p className="mt-2 flex items-center justify-between rounded-lg bg-tint px-3 py-1.5 text-[12px]">
              <span><b>{csvName}</b> · {csvItems.length} rows · {csvItems.filter((i) => i.buyerPrompt).length} with buyer prompt, {csvItems.filter((i) => i.competitorsCited?.length).length} with competitors</span>
              <button className="text-ink2 hover:text-ink" onClick={() => { setCsvItems([]); setCsvName(null); }} aria-label="Remove CSV">×</button>
            </p>
          )}
          <label className="mt-2 flex items-center gap-1.5 text-[11px] text-ink2">
            <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
            Force live re-analysis (bypass cache)
          </label>
        </>
      )}

      {prog && (busy || finished) && (
        <div className="mt-1" aria-live="polite">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-medium">{finished ? "Done." : "Processing"} <span className="num tabular-nums">Processed {prog.done} of {prog.total} URLs{finished ? "" : "…"}</span></span>
            <span className="num tabular-nums text-ink2">{pct}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-brand-solid transition-[width]" style={{ width: `${pct}%` }} /></div>
          <p className="num mt-2 text-[12px] tabular-nums text-ink2">{counts.saved} saved · {counts.cached} already tracked · {counts.error} failed</p>
          {errors.length > 0 && <ul className="mt-2 max-h-28 overflow-y-auto rounded-lg border border-hairline p-2 text-[11px] text-red-600">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        </div>
      )}

      {warnings.length > 0 && (
        <div role="status" className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <p className="flex items-center gap-1 font-medium"><AlertTriangle className="size-3.5" />Some enrichment was skipped</p>
          <ul className="mt-1 list-disc pl-5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}

      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose} disabled={busy}>{finished ? "Done" : "Cancel"}</Button>
        {!finished && <Button variant="primary" onClick={submit} disabled={busy || !items.length || tooMany}>{busy ? "Working…" : `Ingest ${items.length || ""} URL${items.length === 1 ? "" : "s"}`.trim()}</Button>}
      </div>
    </Modal>
  );
}
