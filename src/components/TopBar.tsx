"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download, FileText, Pencil, Plus, ShieldCheck } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { Button, Segmented } from "./ui";

export function TopBar({
  brands, brand, persona, onPersona, onSwitch, onBrand, onAddBrand, onIngest, onAudit, exportHref, playbookHref, onPalette,
}: {
  playbookHref: string;
  onPalette: () => void;
  brands: Brand[];
  brand: Brand;
  onSwitch: (id: string) => void;
  onAddBrand: () => void;
  persona: PersonaMode;
  onPersona: (p: PersonaMode) => void;
  onBrand: () => void;
  onIngest: () => void;
  onAudit: () => void;
  exportHref: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const item = "flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-black/[0.04]";
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="text-[15px] font-semibold tracking-tight">
            Branly<span className="text-brand"> AI</span>
          </span>
          <div ref={ref} className="relative min-w-0">
            <button
              onClick={() => setOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={open}
              title="Switch brand"
              className="flex min-w-0 items-center gap-1.5 rounded-full border border-hairline bg-surface py-1 pl-2 pr-2.5 text-xs font-medium transition-colors hover:bg-black/[0.03]"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">{brand.name}</span>
              <ChevronDown className="size-3 shrink-0 text-ink2" />
            </button>
            {open && (
              <div role="menu" className="absolute left-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-lg border border-hairline bg-white py-1 shadow-lg">
                {brands.map((b) => (
                  <button key={b.id} role="menuitemradio" aria-checked={b.id === brand.id} className={item} onClick={() => { setOpen(false); onSwitch(b.id); }}>
                    <Check className={`size-3 shrink-0 ${b.id === brand.id ? "text-brand" : "opacity-0"}`} />
                    <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                    <span className="truncate text-[11px] text-ink2">{b.domain}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-hairline" />
                <button role="menuitem" className={item} onClick={() => { setOpen(false); onBrand(); }}>
                  <Pencil className="size-3 shrink-0 text-ink2" />Edit Active Brand / Voice Guide
                </button>
                <button role="menuitem" className={item} onClick={() => { setOpen(false); onAddBrand(); }}>
                  <Plus className="size-3 shrink-0 text-ink2" />Add New Brand
                </button>
              </div>
            )}
          </div>
        </div>

        <Segmented
          value={persona}
          onChange={onPersona}
          options={[
            { value: "branly_agency", label: "Branly AI Desk" },
            { value: "brand_direct", label: "Client Direct" },
          ]}
        />

        <div className="flex flex-1 items-center justify-end gap-2">
          <Button variant="primary" onClick={onIngest}>
            <Plus className="size-3.5" />
            <span className="hidden lg:inline">Ingest Cited URLs</span>
          </Button>
          <button onClick={onPalette} aria-label="Open command palette" className="hidden h-8 items-center rounded-lg border border-hairline bg-surface px-2 text-[11px] font-medium text-ink2 transition-colors hover:bg-black/[0.03] md:inline-flex">
            ⌘K
          </button>
          <a
            href={exportHref}
            download
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-[13px] font-medium transition-colors hover:bg-black/[0.03]"
          >
            <Download className="size-3.5" />
            <span className="hidden lg:inline">Export CSV</span>
          </a>
          <a
            href={playbookHref}
            download
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-[13px] font-medium transition-colors hover:bg-black/[0.03]"
          >
            <FileText className="size-3.5" />
            <span className="hidden xl:inline">Export Playbook</span>
          </a>
          <Button onClick={onAudit}>
            <ShieldCheck className="size-3.5" />
            <span className="hidden lg:inline">Accuracy Audit</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
