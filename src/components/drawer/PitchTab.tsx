"use client";

import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { AssetFields, Brand, PersonaMode, Publication } from "@/lib/types";
import { freshness, freshnessHook, insertHook } from "@/lib/freshness";
import { Extractability } from "./Extractability";
import { archetype, tableRow, topSummaryHook } from "@/lib/tactics";
import { slotHook } from "./TacticsTab";
import { notify } from "@/lib/notify";
import { ANGLES, PITCH_ANGLES, angleCopy, applyHook } from "@/lib/copy";
import { wordCount } from "@/lib/utils";
import { Badge, Button, CopyButton, inputCls } from "../ui";

type Props = {
  draft: AssetFields;
  set: (k: keyof AssetFields, v: string) => void;
  commit: () => void;
  patch: (p: Partial<AssetFields>) => void;
};

export function Block({ label, meta, action, copy, children }: { label: string; meta?: React.ReactNode; action?: React.ReactNode; copy: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-hairline bg-surface p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">{label}</h3>
        <div className="flex items-center gap-2">
          {meta}
          {action}
          <CopyButton text={copy} />
        </div>
      </div>
      {children}
    </section>
  );
}

export function PitchTab({
  pub, brand, persona, draft, set, commit, patch, onRegenerate,
}: Props & { pub: Publication; brand: Brand; persona: PersonaMode; onRegenerate: (angle: number, note?: string) => Promise<{ engine: string; angle: string }> }) {
  const [angle, setAngle] = useState(0);
  const [strategy, setStrategy] = useState<number | null>(null);
  const hookRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [guide, setGuide] = useState("");
  const target = pub.articleAnatomy.wordCountAvg;
  const words = wordCount(draft.publicationBlurb);

  const pick = (i: number) => {
    const { subject, hook } = angleCopy(brand, pub, i, persona);
    patch({ pitchSubject: subject, pitchBody: applyHook(draft.pitchBody, hook, hookRef.current) });
    hookRef.current = hook;
    setStrategy(i);
  };

  const regen = async () => {
    const next = angle + 1;
    setBusy(true);
    setNote(null);
    try {
      const r = await onRegenerate(next, guide.trim());
      setAngle(next);
      setNote(`Angle: ${r.angle} (${r.engine === "gemini" ? "Gemini, both personas" : "template, add a Gemini key for notes"})`);
    } catch {
      setNote("Could not regenerate. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wide text-ink2">Pitch style</span>
          <span className="text-[11px] text-ink2">{freshness(pub).label}</span>
        </div>
        <div role="radiogroup" aria-label="Strategic pitch angle" className="grid grid-cols-2 gap-1.5">
          {PITCH_ANGLES.map((a, i) => (
            <button
              key={a}
              role="radio"
              aria-checked={strategy === i}
              onClick={() => pick(i)}
              className={`rounded-lg border px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none ${strategy === i ? "border-brand bg-tint text-ink" : "border-hairline text-ink2 hover:text-ink"}`}
            >
              {a}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => patch({ pitchBody: insertHook(draft.pitchBody, freshnessHook(pub, brand)) })}
          className="mt-1.5 rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
        >
          + Insert Freshness Angle
        </button>
      </div>

      <Block label="Subject line" copy={draft.pitchSubject}>
        <input className={inputCls} value={draft.pitchSubject} onChange={(e) => set("pitchSubject", e.target.value)} onBlur={commit} aria-label="Subject line" />
      </Block>
      <Block label="Outreach email" copy={draft.pitchBody}>
        <textarea className={`${inputCls} min-h-[300px] leading-relaxed`} value={draft.pitchBody} onChange={(e) => set("pitchBody", e.target.value)} onBlur={commit} aria-label="Outreach email body" />
      </Block>
      <Block
        label="Publication-shaped blurb"
        copy={draft.publicationBlurb}
        meta={<Badge tone={/bullet/i.test(pub.articleAnatomy.formatStyle) || Math.abs(words - target) <= 8 ? "emerald" : "amber"}><span className="num tabular-nums">{words} / {target} words</span></Badge>}
      >
        <textarea className={`${inputCls} min-h-[110px] leading-relaxed`} value={draft.publicationBlurb} onChange={(e) => set("publicationBlurb", e.target.value)} onBlur={commit} aria-label="Product blurb" />
        <Extractability blurb={draft.publicationBlurb} pub={pub} brand={brand} />
      </Block>
      <details className="rounded-xl border border-hairline bg-surface p-3">
        <summary className="cursor-pointer text-[12px] font-medium text-ink2">More options (rewrite with AI, hooks, comparison-table row)</summary>
        <div className="mt-3 space-y-3">
      <div className="rounded-lg bg-tint px-3 py-2 text-[12px]">
        <b>{archetype(pub).name}.</b> <span className="text-ink2">{archetype(pub).tip}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => { patch({ pitchBody: applyHook(draft.pitchBody, topSummaryHook(brand, pub), null) }); notify("Top summary box request added"); }} className="rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none" title="44.2% of ChatGPT citations come from the top 30% of a page">
          Request Top Summary Box Placement
        </button>
        <button type="button" onClick={() => { const h = slotHook(brand, pub); patch({ pitchSubject: h.subject, pitchBody: applyHook(draft.pitchBody, h.hook, null) }); notify("Slot takeover angle applied"); }} className="rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
          Apply Slot Takeover Angle
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={guide}
            maxLength={500}
            onChange={(e) => setGuide(e.target.value)}
            placeholder="Optional note, e.g. Focus on ₹ pricing and marathon durability"
            aria-label="Regeneration note"
          />
          <Button size="sm" onClick={regen} disabled={busy} className="h-auto shrink-0">
            <RefreshCw className={busy ? "size-3.5 animate-spin" : "size-3.5"} />
            Regenerate Angle
          </Button>
        </div>
        <p className="text-xs text-ink2">{note ?? `Angle: ${ANGLES[0]} (default)`}</p>
      </div>

          <TableRowBlock brand={brand} pub={pub} />
        </div>
      </details>
    </div>
  );
}

function TableRowBlock({ brand, pub }: { brand: Brand; pub: Publication }) {
  const [html, setHtml] = useState(false);
  const t = tableRow(brand, pub);
  const text = html ? t.html : `${t.header}\n|---|---|---|---|---|\n${t.row}`;
  return (
    <Block
      label="Comparison table row · +34% Gemini lift"
      copy={html ? t.html : t.row}
      meta={<button type="button" onClick={() => setHtml((h) => !h)} className="text-[11px] font-medium text-brand hover:underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{html ? "Markdown" : "HTML"}</button>}
    >
      <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed">{text}</pre>
      <p className="mt-1.5 text-[10px] text-ink2">Built from the brand&apos;s proof points. Match the column order of the article&apos;s own table.</p>
    </Block>
  );
}
