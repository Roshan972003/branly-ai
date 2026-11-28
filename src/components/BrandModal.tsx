"use client";

import { useState } from "react";
import type { Brand } from "@/lib/types";
import { Button, Field, Modal, inputCls } from "./ui";

export type BrandPatch = Pick<Brand, "name" | "domain" | "category" | "competitors" | "valueProps" | "voiceGuide">;
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function BrandForm({ brand, onClose, onSave, onReset, isNew }: { brand: Brand; onClose: () => void; onSave: (b: BrandPatch) => Promise<void>; onReset?: () => Promise<void>; isNew?: boolean }) {
  const [name, setName] = useState(brand.name);
  const [domain, setDomain] = useState(brand.domain);
  const [category, setCategory] = useState(brand.category);
  const [competitors, setCompetitors] = useState(brand.competitors.join(", "));
  const [props, setProps] = useState(brand.valueProps.join("\n"));
  const [voice, setVoice] = useState(brand.voiceGuide);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await onSave({
        name, domain, category, voiceGuide: voice,
        competitors: competitors.split(",").map((x) => x.trim()).filter(Boolean),
        valueProps: lines(props),
      });
      onClose();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!confirm("Delete all current rows and reload the 3 demo brands (Neeman's, Minimalist, boAt)?")) return;
    setBusy(true);
    setErr(null);
    try {
      await onReset?.();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Brand name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Domain"><input className={inputCls} value={domain} onChange={(e) => setDomain(e.target.value)} /></Field>
      </div>
      <Field label="Category"><input className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
      <Field label="Competitors" hint="Comma separated"><input className={inputCls} value={competitors} onChange={(e) => setCompetitors(e.target.value)} /></Field>
      <Field label="Proof points" hint="One per line. Used to build blurbs, so keep each one factual and checkable. Proof points researched by AI come from public sources and can be out of date: check them before sending.">
        <textarea className={`${inputCls} min-h-[110px]`} value={props} onChange={(e) => setProps(e.target.value)} />
      </Field>
      <Field label="Branly voice guide" hint="Style brief for Regenerate Angle when a Gemini key is configured. Template drafts use the proof points above.">
        <textarea className={`${inputCls} min-h-[80px]`} value={voice} onChange={(e) => setVoice(e.target.value)} />
      </Field>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      <div className="flex items-center justify-between gap-2 pt-1">
        {isNew || !onReset ? <span /> : <button type="button" className="text-[11px] text-ink2 hover:underline disabled:opacity-50" onClick={reset} disabled={busy}>Reset Demo Data</button>}
        <div className="flex gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>{busy ? "Saving…" : isNew ? "Create brand" : "Save"}</Button>
        </div>
      </div>
    </div>
  );
}

export function BrandModal({ brand, onClose, onSave, onReset }: { brand: Brand; onClose: () => void; onSave: (b: BrandPatch) => Promise<void>; onReset?: () => Promise<void> }) {
  return (
    <Modal title="Brand & Voice Guide" subtitle="Changes apply to every new or regenerated draft. Existing drafts are not rewritten." onClose={onClose}>
      <BrandForm brand={brand} onClose={onClose} onSave={onSave} onReset={onReset} />
    </Modal>
  );
}
