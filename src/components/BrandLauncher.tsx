"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, Sparkles } from "lucide-react";
import type { Brand } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ingestAll } from "@/lib/client-ingest";
import { BrandForm, type BrandPatch } from "./BrandModal";
import { Button, Modal, inputCls } from "./ui";
import { StepList } from "./StepList";

const EXAMPLES = ["Wakefit", "Nothing", "Sugar Cosmetics", "Ultrahuman"];
const EMPTY: Brand = { id: "", name: "", domain: "", category: "", competitors: [], valueProps: [], voiceGuide: "", createdAt: "" };

type Discovered = { ok: boolean; error?: string; warning?: string; brand?: Brand; citedArticleUrls?: string[] };

/**
 * One input: a company name. Step 1 saves the brand (fast). Step 2 analyses the cited articles two at a time,
 * so a slow site can only ever cost one small request, never the brand.
 */
export function BrandLauncher({ onClose, onManual, onCreated, onFinished }: {
  onClose: () => void;
  onManual: (b: BrandPatch) => Promise<void>;
  /** Called as soon as the brand exists, so the workspace can switch to it. */
  onCreated: (brand: Brand) => void;
  /** Called when analysis ends (or fails), to refresh the snapshot. */
  onFinished: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(-1);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [created, setCreated] = useState<Brand | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [adv, setAdv] = useState(false);

  const run = async (brandName = name) => {
    const n = brandName.trim();
    if (n.length < 2 || busy) return;
    setName(n);
    setBusy(true);
    setErr(null);
    setNotes([]);
    setFinished(false);
    setCreated(null);
    setStage(0);
    setProgress({ done: 0, total: 0 });
    let brand: Brand | null = null;
    try {
      const res = await fetch("/api/brands/discover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brandName: n }) });
      const data = (await res.json().catch(() => null)) as Discovered | null;
      if (!data) throw new Error(res.status === 504 ? "The research request timed out. Try again, or use the full brand name." : `Research failed (${res.status}). Try again.`);
      if (!data.ok || !data.brand) throw new Error(data.error ?? "Research failed");
      brand = data.brand;
      setCreated(brand);
      onCreated(brand); // the brand is saved and active from here on
      if (data.warning) setNotes([data.warning]);

      const urls = data.citedArticleUrls ?? [];
      if (urls.length) {
        setStage(1);
        setProgress({ done: 0, total: urls.length });
        const r = await ingestAll(brand.id, urls.map((url) => ({ url })), { chunk: 2, onProgress: (d, t) => setProgress({ done: d, total: t }) });
        if (r.failed) setNotes((x) => [...x, `${r.failed} article${r.failed > 1 ? "s" : ""} could not be analysed. They can be retried with Ingest URLs.`]);
        if (r.warnings.length) setNotes((x) => [...x, ...r.warnings.slice(0, 3)]);
      }
      setStage(2);
      setFinished(true);
    } catch (e) {
      setErr((e as Error).message);
      setStage(-1);
    } finally {
      setBusy(false);
      if (brand) await onFinished().catch(() => {});
    }
  };

  const steps = [
    "Step 1/2: Researching brand, rivals & verified ₹/$ specs",
    `Step 2/2: Analyzing cited articles${progress.total ? ` (${Math.min(progress.done, progress.total)} of ${progress.total})` : ""}…`,
  ];

  return (
    <Modal wide title="Add New Brand" subtitle="Enter a company name. Branly researches it, saves the workspace, then analyses the listicles AI cites." onClose={busy ? () => {} : onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink2">Enter any company or brand name</span>
          <input autoFocus className={cn(inputCls, "h-11 text-[15px]")} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wakefit" disabled={busy} maxLength={80} aria-label="Company or brand name" />
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-ink2">Try:</span>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" disabled={busy} onClick={() => void run(x)} className="rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:opacity-50">
              {x}
            </button>
          ))}
        </div>
        <Button type="submit" variant="primary" className="mt-4 h-10 w-full text-sm" disabled={busy || name.trim().length < 2}>
          <Sparkles className="size-4" />
          {busy ? "Working…" : "Research & Build Workspace"}
        </Button>
      </form>

      {stage >= 0 && <StepList steps={steps} stage={stage} finished={finished} />}
      {created && <p role="status" className="mt-3 text-[13px]"><b>{created.name}</b> <span className="text-ink2">({created.domain}) is saved and active in the workspace.</span></p>}
      {notes.map((n) => <p key={n} role="status" className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{n}</p>)}
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{err}{created ? " The brand is saved; you can add articles with Ingest URLs." : ""}</p>}
      {finished && <div className="mt-4 flex justify-end"><Button variant="primary" onClick={onClose}>Open workspace</Button></div>}

      <div className="mt-5 border-t border-hairline pt-3">
        <button type="button" onClick={() => setAdv((a) => !a)} aria-expanded={adv} disabled={busy} className="flex w-full items-center justify-between text-xs font-medium text-ink2 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:opacity-50">
          Advanced: Edit or enter details manually
          <ChevronDown className={cn("size-4 transition-transform", adv && "rotate-180")} />
        </button>
        {adv && <div className="mt-3"><BrandForm isNew brand={EMPTY} onClose={onClose} onSave={onManual} /></div>}
      </div>
    </Modal>
  );
}
