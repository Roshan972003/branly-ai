"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ingestAll, type IngestItem } from "@/lib/client-ingest";
import { Button, Modal } from "./ui";
import { StepList } from "./StepList";

/** Re-runs live analysis on a list of URLs, 2 at a time, with the shared progress banner. */
export function BatchModal({ brandId, title, subtitle, items, onClose, onDone }: { brandId: string; title: string; subtitle: string; items: IngestItem[]; onClose: () => void; onDone: () => Promise<void> }) {
  const [prog, setProg] = useState({ done: 0, total: items.length });
  const [notes, setNotes] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const r = await ingestAll(brandId, items, { force: true, chunk: 2, onProgress: (d, t) => setProg({ done: d, total: t }) });
        if (r.failed) setNotes((x) => [...x, `${r.failed} could not be re-analysed.`]);
        if (r.warnings.length) setNotes((x) => [...x, ...r.warnings.slice(0, 3)]);
        setFinished(true);
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        await onDone().catch(() => {});
      }
    })();
  }, [brandId, items, onDone]);

  const working = !finished && !err;
  return (
    <Modal title={title} subtitle={subtitle} onClose={working ? () => {} : onClose}>
      <StepList steps={[`Re-analyzing articles (${Math.min(prog.done, prog.total)} of ${prog.total})…`]} stage={0} finished={finished} />
      {notes.map((n) => <p key={n} role="status" className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{n}</p>)}
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
      <div className="mt-4 flex justify-end"><Button variant={finished ? "primary" : "secondary"} onClick={onClose} disabled={working}>{working ? "Working…" : "Close"}</Button></div>
    </Modal>
  );
}
