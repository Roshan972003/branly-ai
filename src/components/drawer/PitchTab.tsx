"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { AssetFields, Brand, Publication } from "@/lib/types";
import { freshness, freshnessHook, insertHook } from "@/lib/freshness";
import { Extractability } from "./Extractability";
import { ANGLES } from "@/lib/copy";
import { wordCount } from "@/lib/utils";
import { Badge, Button, CopyButton, inputCls } from "../ui";
import { GmailButton, type Stage } from "./GmailButton";

type Props = {
  draft: AssetFields;
  set: (k: keyof AssetFields, v: string) => void;
  commit: () => void;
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
  pub, brand, draft, set, commit, onRegenerate, onSent,
}: Props & { pub: Publication; brand: Brand; onSent: (stage: Stage, how: "gmail" | "fallback") => void; onRegenerate: (angle: number, note?: string) => Promise<{ engine: string; angle: string }> }) {
  const [angle, setAngle] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [guide, setGuide] = useState("");
  const target = pub.articleAnatomy.wordCountAvg;
  const words = wordCount(draft.publicationBlurb);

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

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { set("pitchBody", insertHook(draft.pitchBody, freshnessHook(pub, brand))); setTimeout(commit, 0); }}
          className="rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-black/[0.03]"
        >
          + Insert Freshness Angle
        </button>
        <span className="text-[11px] text-ink2">{freshness(pub).label}</span>
      </div>

      <Block label="Subject line" copy={draft.pitchSubject}>
        <input className={inputCls} value={draft.pitchSubject} onChange={(e) => set("pitchSubject", e.target.value)} onBlur={commit} aria-label="Subject line" />
      </Block>
      <Block label="Outreach email" copy={draft.pitchBody} action={<GmailButton pub={pub} subject={draft.pitchSubject} body={draft.pitchBody} stage="day0" onSent={onSent} />}>
        <textarea className={`${inputCls} min-h-[300px] leading-relaxed`} value={draft.pitchBody} onChange={(e) => set("pitchBody", e.target.value)} onBlur={commit} aria-label="Outreach email body" />
      </Block>
      <Block
        label="Publication-shaped blurb"
        copy={draft.publicationBlurb}
        meta={<Badge tone={/bullet/i.test(pub.articleAnatomy.formatStyle) || Math.abs(words - target) <= 8 ? "emerald" : "amber"}><span className="tabular-nums">{words} / {target} words</span></Badge>}
      >
        <textarea className={`${inputCls} min-h-[110px] leading-relaxed`} value={draft.publicationBlurb} onChange={(e) => set("publicationBlurb", e.target.value)} onBlur={commit} aria-label="Product blurb" />
        <Extractability blurb={draft.publicationBlurb} pub={pub} brand={brand} />
      </Block>
    </div>
  );
}
