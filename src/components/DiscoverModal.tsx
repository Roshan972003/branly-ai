"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ingestAll } from "@/lib/client-ingest";
import { Button, Modal } from "./ui";
import { StepList } from "./StepList";

type Found = { ok: boolean; error?: string; warning?: string; urls?: { url: string; prompt: string }[]; alreadyTracked?: number };

/** Finds up to 10 new cited listicles for the active brand, then analyses them 2 at a time. Same banner as Add New Brand. */
export function DiscoverModal({ brandId, brandName, onClose, onDone }: { brandId: string; brandName: string; onClose: () => void; onDone: () => Promise<void> }) {
  const [stage, setStage] = useState(0);
  const [prog, setProg] = useState({ done: 0, total: 0 });
  const [notes, setNotes] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [added, setAdded] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const res = await fetch(`/api/brands/${brandId}/expand-citations`, { method: "POST" });
        const data = (await res.json().catch(() => null)) as Found | null;
        if (!data) throw new Error(res.status === 504 ? "The search timed out. Try again." : `Discovery failed (${res.status}). Try again.`);
        if (!data.ok) throw new Error(data.error ?? "Discovery failed");
        const urls = data.urls ?? [];
        if (data.warning) setNotes([data.warning]);
        if (urls.length) {
          setStage(1);
          setProg({ done: 0, total: urls.length });
          const r = await ingestAll(brandId, urls.map((u) => ({ url: u.url, buyerPrompt: u.prompt })), { chunk: 2, onProgress: (d, t) => setProg({ done: d, total: t }) });
          setAdded(urls.length - r.failed);
          if (r.failed) setNotes((x) => [...x, `${r.failed} article${r.failed > 1 ? "s" : ""} could not be analysed. Retry them with Ingest URLs.`]);
          if (r.warnings.length) setNotes((x) => [...x, ...r.warnings.slice(0, 3)]);
        }
        setStage(2);
        setFinished(true);
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        await onDone().catch(() => {});
      }
    })();
  }, [brandId, onDone]);

  const steps = [
    "Step 1/2: Finding new cited listicles (best … in India 2026, top … buying guide)",
    `Step 2/2: Analyzing cited articles${prog.total ? ` (${Math.min(prog.done, prog.total)} of ${prog.total})` : ""}…`,
  ];
  const working = !finished && !err;
  return (
    <Modal title="Discover More Cited Articles" subtitle={`Finding up to 10 new URLs for ${brandName}. Articles already tracked are skipped.`} onClose={working ? () => {} : onClose}>
      <StepList steps={steps} stage={stage} finished={finished} />
      {notes.map((n) => <p key={n} role="status" className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{n}</p>)}
      {finished && added > 0 && <p role="status" className="mt-3 text-[13px] font-medium text-emerald-700">Added {added} article{added > 1 ? "s" : ""} to {brandName}.</p>}
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
      <div className="mt-4 flex justify-end"><Button variant={finished ? "primary" : "secondary"} onClick={onClose} disabled={working}>{working ? "Working…" : "Close"}</Button></div>
    </Modal>
  );
}
