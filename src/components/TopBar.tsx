"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Code2, Compass, FileText, Pencil, Plus, Presentation, Radar, Search } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { Button } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { ModeSwitch } from "./ModeSwitch";

export function TopBar({
  brands, brand, persona, onPersona, onSwitch, onBrand, onAddBrand, onIngest, onApi, onDiscover, playbookHref, onPalette, onPresent,
}: {
  brands: Brand[];
  brand: Brand;
  persona: PersonaMode;
  onPersona: (p: PersonaMode) => void;
  onSwitch: (id: string) => void;
  onBrand: () => void;
  onAddBrand: () => void;
  onIngest: () => void;
  onApi: () => void;
  onDiscover: () => void;
  playbookHref: string;
  onPalette: () => void;
  onPresent: () => void;
}) {
  const agency = persona === "branly_agency";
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

  const menu = open && (
    <div role="menu" className="absolute left-0 top-full z-40 mt-1.5 w-64 overflow-hidden rounded-xl border border-hairline bg-surface py-1 shadow-2xl">
      <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink2">{agency ? "Client portfolio" : "Switch client"}</p>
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
      {agency && (
        <button role="menuitem" className={item} onClick={() => { setOpen(false); onAddBrand(); }}>
          <Plus className="size-3 shrink-0 text-ink2" />Add New Brand
        </button>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/80 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-4 sm:gap-3 sm:px-6">
        {agency ? (
          <>
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight md:hidden">Branly<span className="text-brand"> AI</span></span>
            <div ref={ref} className="relative min-w-0">
              <button
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`Client: ${brand.name}. Switch client`}
                className="flex min-w-0 items-center gap-2 rounded-xl border border-brand/40 bg-surface py-1.5 pl-3 pr-3 text-[13px] font-semibold transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
              >
                <span className="size-2 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                <span className="truncate">{brand.name}</span>
                <ChevronDown className="size-3.5 shrink-0 text-ink2" />
              </button>
              {menu}
            </div>
            <span className="num hidden items-center gap-1.5 rounded-md border border-brand/30 bg-tint px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-brand xl:inline-flex"><Radar className="size-3" />Branly AI · Agency Command</span>
          </>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-solid text-[12px] font-bold text-white">{brand.name.slice(0, 2).toUpperCase()}</span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-tight">{brand.name} <span className="font-normal text-ink2">· Direct PR &amp; Growth Desk</span></p>
                <p className="num truncate text-[10px] text-amber-600">{brand.domain}</p>
              </div>
              <div ref={ref} className="relative">
                <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Switch client" className="inline-flex h-7 items-center gap-1 rounded-full border border-hairline bg-surface px-2.5 text-[11px] font-medium text-ink2 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
                  Switch Client<ChevronDown className="size-3" />
                </button>
                {menu}
              </div>
            </div>
          </>
        )}

        <ModeSwitch className="ml-auto hidden sm:inline-flex" value={persona} onChange={onPersona} />

        <div className="flex items-center gap-2">
          <button onClick={onPalette} aria-label="Open command palette (Command K)" className="inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-2.5 text-[11px] font-medium text-ink2 transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            <Search className="size-3.5" />
            <kbd className="hidden rounded border border-hairline px-1 text-[10px] md:inline">⌘K</kbd>
          </button>
          {agency && (
            <>
              <Button onClick={onApi} aria-label="API and Branly Webhook"><Code2 className="size-3.5" /><span className="hidden 2xl:inline">API &amp; Branly Webhook</span></Button>
              <Button onClick={onDiscover} aria-label="Discover More, plus 15 URLs"><Compass className="size-3.5" /><span className="hidden 2xl:inline">Discover More (+15 URLs)</span></Button>
            </>
          )}
          <Button variant="primary" onClick={onIngest} aria-label={agency ? "Ingest Cited URLs" : "Add Target Articles"}>
            <Plus className="size-3.5" />
            <span className="hidden xl:inline">{agency ? "Ingest Cited URLs" : "Add Target Articles"}</span>
          </Button>
          <Button onClick={onPresent} aria-label="Present Mode">
            <Presentation className="size-3.5" />
            <span className="hidden 2xl:inline">Present Mode</span>
          </Button>
          {!agency && (
            <a href={playbookHref} download aria-label="Export PR Playbook" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-[13px] font-medium transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
              <FileText className="size-3.5" /><span className="hidden 2xl:inline">Export PR Playbook</span>
            </a>
          )}
          <ThemeToggle />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-1.5 text-[11px] text-ink2 sm:px-6">
        <p className="min-w-0 truncate">
          {agency
            ? <><b className="text-brand">Branly AI Desk</b> · Agency operators managing AI-citation outreach across the client portfolio.</>
            : <><b className="text-brand">Client Direct</b> · the in-house PR &amp; partnerships team at {brand.name}, working the pipeline directly.</>}
        </p>
        <ModeSwitch className="sm:hidden" value={persona} onChange={onPersona} />
      </div>
    </header>
  );
}
