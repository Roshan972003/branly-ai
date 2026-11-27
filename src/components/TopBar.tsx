"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, FileText, Pencil, Plus, Search } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { Button, Segmented } from "./ui";
import { ThemeToggle } from "./ThemeToggle";

export function TopBar({
  brands, brand, persona, onPersona, onSwitch, onBrand, onAddBrand, onIngest, playbookHref, onPalette,
}: {
  brands: Brand[];
  brand: Brand;
  persona: PersonaMode;
  onPersona: (p: PersonaMode) => void;
  onSwitch: (id: string) => void;
  onBrand: () => void;
  onAddBrand: () => void;
  onIngest: () => void;
  playbookHref: string;
  onPalette: () => void;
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
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-tint focus-visible:bg-tint focus-visible:outline-none";
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/80 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight md:hidden">Branly<span className="text-brand"> AI</span></span>
        <div ref={ref} className="relative min-w-0">
          <button
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Brand: ${brand.name}. Switch brand`}
            className="flex min-w-0 items-center gap-1.5 rounded-full border border-hairline bg-surface py-1 pl-2.5 pr-2.5 text-xs font-medium transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
          >
            <span className="size-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
            <span className="truncate">{brand.name}</span>
            <ChevronDown className="size-3 shrink-0 text-ink2" />
          </button>
          {open && (
            <div role="menu" className="absolute left-0 top-full z-40 mt-1.5 w-64 overflow-hidden rounded-xl border border-hairline bg-surface py-1 shadow-2xl">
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

        <Segmented
          className="hidden sm:inline-flex"
          value={persona}
          onChange={onPersona}
          options={[
            { value: "branly_agency", label: "Branly AI Desk" },
            { value: "brand_direct", label: "Client Direct" },
          ]}
        />

        <div className="ml-auto flex items-center gap-2">
          <button onClick={onPalette} aria-label="Open command palette (Command K)" className="inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-2.5 text-[11px] font-medium text-ink2 transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            <Search className="size-3.5" />
            <span className="hidden md:inline">Search or jump</span>
            <kbd className="hidden rounded border border-hairline px-1 text-[10px] md:inline">⌘K</kbd>
          </button>
          <Button variant="primary" onClick={onIngest} aria-label="Ingest URLs">
            <Plus className="size-3.5" />
            <span className="hidden lg:inline">Ingest URLs</span>
          </Button>
          <a
            href={playbookHref}
            download
            aria-label="Export Playbook"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-[13px] font-medium transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
          >
            <FileText className="size-3.5" />
            <span className="hidden xl:inline">Export Playbook</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
      <div className="px-4 pb-2 sm:hidden">
        <Segmented
          value={persona}
          onChange={onPersona}
          options={[
            { value: "branly_agency", label: "Branly AI Desk" },
            { value: "brand_direct", label: "Client Direct" },
          ]}
        />
      </div>
    </header>
  );
}
