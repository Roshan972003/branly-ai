"use client";

import { useState } from "react";
import { AlertTriangle, Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Modal, inputCls } from "./ui";

const STEPS = [
  ["scraping", "Scraping Page"],
  ["contacts", "Resolving Public Contacts"],
  ["analyzing", "Analyzing Anatomy & Drafting Copy"],
  ["saved", "Saved"],
] as const;
type Step = (typeof STEPS)[number][0] | "cached" | "error";
interface Row { step: Step; message?: string }

const SAMPLE = [
  "https://www.gqindia.com/content/best-running-shoes-for-men",
  "https://www.mensxp.com/fashion/shoes/179708-must-have-stylish-sneakers-that-go-with-every-outfit.html",
  "https://www.gearpatrol.com/fitness/a406875/best-running-shoes/",
].join("\n");

export function IngestModal({ brandId, onClose, onDone }: { brandId: string; onClose: () => void; onDone: () => Promise<void> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [force, setForce] = useState(false);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const urls = [...new Set(text.split(/\s+/).filter(Boolean))];
  const tooMany = urls.length > 15;

  const submit = async () => {
    setBusy(true);
    setErr(null);
    setWarnings([]);
    setRows(Object.fromEntries(urls.map((u) => [u, { step: "scraping" as Step }])));
    try {
      const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ urls, brandId, force }) });
      if (!res.ok || !res.body) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Ingest failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const ev = JSON.parse(line) as { url?: string; step?: Step; message?: string; warnings?: string[] };
          if (ev.url && ev.step) setRows((r) => ({ ...r, [ev.url!]: { step: ev.step!, message: ev.message } }));
          if (ev.warnings?.length) setWarnings((w) => [...new Set([...w, ...ev.warnings!])]);
        }
      }
      await onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const started = Object.keys(rows).length > 0;
  return (
    <Modal wide title="Ingest Cited URLs" subtitle="Paste 1–15 third-party articles AI assistants cite for your category, one per line." onClose={onClose}>
      {!started || !busy ? (
        <>
          <textarea
            className={`${inputCls} min-h-[130px] font-mono text-xs`}
            placeholder={"https://www.example.com/best-running-shoes"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Cited URLs"
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink2">
            <button className="font-medium text-brand hover:underline" onClick={() => setText(SAMPLE)}>Load Sample Brand URLs</button>
            <span className={cn("tabular-nums", tooMany && "text-red-600")}>{urls.length}/15</span>
          </div>
          <label className="mt-2 flex items-center gap-1.5 text-[11px] text-ink2">
            <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
            Force live re-analysis (bypass cache)
          </label>
        </>
      ) : null}

      {started && (
        <ul className="mt-3 divide-y divide-hairline rounded-lg border border-hairline">
          {Object.entries(rows).map(([url, r]) => {
            const idx = STEPS.findIndex(([k]) => k === r.step);
            return (
              <li key={url} className="px-3 py-2">
                <p className="truncate text-xs font-medium">{url}</p>
                {r.step === "error" ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600"><X className="size-3" />{r.message}</p>
                ) : r.step === "cached" ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-700"><Check className="size-3" />{r.message}</p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {STEPS.map(([k, label], i) => {
                      const done = i < idx || r.step === "saved";
                      const active = i === idx && r.step !== "saved";
                      return (
                        <span key={k} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium", done ? "bg-emerald-50 text-emerald-700" : active ? "bg-sky-50 text-sky-700" : "bg-black/[0.04] text-ink2")}>
                          {done ? <Check className="size-3" /> : active ? <Loader2 className="size-3 animate-spin" /> : null}
                          {label}
                        </span>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {warnings.length > 0 && (
        <div role="status" className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <p className="flex items-center gap-1 font-medium"><AlertTriangle className="size-3.5" />Some enrichment was skipped</p>
          <ul className="mt-1 list-disc pl-5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          <p className="mt-1">Add the keys to <code>.env.local</code> (see <code>.env.local.example</code>) and restart.</p>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}

      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>{started && !busy ? "Done" : "Cancel"}</Button>
        <Button variant="primary" onClick={submit} disabled={busy || !urls.length || tooMany}>
          {busy ? "Working…" : `Ingest ${urls.length || ""} URL${urls.length === 1 ? "" : "s"}`.trim()}
        </Button>
      </div>
    </Modal>
  );
}
