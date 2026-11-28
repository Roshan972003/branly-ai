"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Compass, Download, LogOut, Plug, FileText, Keyboard, MoreHorizontal, Pencil, Plus, Presentation, Search, Code2, Upload } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { Button } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { ModeSwitch } from "./ModeSwitch";

type MenuItem = { label: string; hint: string; icon: React.ReactNode; run?: () => void; href?: string; newTab?: boolean };

/** A small dropdown used for "Add articles" and "More". */
function Menu({ label, icon, items, primary, iconOnly }: { label: string; icon: React.ReactNode; items: MenuItem[]; primary?: boolean; iconOnly?: boolean }) {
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
  const row = "flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-tint focus-visible:bg-tint focus-visible:outline-none";
  return (
    <div ref={ref} className="relative">
      <Button variant={primary ? "primary" : "secondary"} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={label} className={iconOnly ? "w-8 px-0" : undefined}>
        {icon}
        {!iconOnly && <span className="hidden sm:inline">{label}</span>}
        {!iconOnly && <ChevronDown className="size-3" />}
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-hairline bg-surface py-1 shadow-2xl">
          {items.map((it) => {
            const body = (<><span className="mt-0.5 text-ink2">{it.icon}</span><span><span className="block text-[13px] font-medium">{it.label}</span><span className="block text-[11px] text-ink2">{it.hint}</span></span></>);
            return it.href ? (
              <a key={it.label} role="menuitem" href={it.href} {...(it.newTab ? { target: "_blank", rel: "noreferrer" } : { download: true })} className={row} onClick={() => setOpen(false)}>{body}</a>
            ) : (
              <button key={it.label} role="menuitem" className={row} onClick={() => { setOpen(false); it.run?.(); }}>{body}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TopBar({
  brands, brand, persona, onPersona, onSwitch, onBrand, onAddBrand, onIngest, onApi, onDiscover, playbookHref, csvHref, mailHref, onShortcuts, onPalette, onPresent, full, onFull, syncedAt, syncing, onSync, onIntegrations, onSignOut,
}: {
  onSignOut?: () => void;
  onIntegrations: () => void;
  full: boolean;
  onFull: (f: boolean) => void;
  csvHref: string;
  mailHref: string;
  onShortcuts: () => void;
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
  syncedAt: number;
  syncing: boolean;
  onSync: () => void;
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
    <div role="menu" className="absolute left-0 top-full z-40 mt-1.5 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-hairline bg-surface py-1 shadow-2xl">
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

        <ModeSwitch compact className="ml-auto hidden sm:inline-flex" value={persona} onChange={onPersona} />

        <div className="flex items-center gap-2">
          <button onClick={onPalette} aria-label="Search and jump (Command K)" title="Search or jump anywhere (⌘K)" className="inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-2.5 text-[11px] font-medium text-ink2 transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            <Search className="size-3.5" />
            <kbd className="hidden rounded border border-hairline px-1 text-[10px] md:inline">⌘K</kbd>
          </button>
          <Menu
            label="Add articles"
            primary
            icon={<Plus className="size-3.5" />}
            items={[
              { label: "Find more automatically", hint: "Searches for new 'best of' articles", icon: <Compass className="size-3.5" />, run: onDiscover },
              { label: "Paste URLs or upload a CSV", hint: "Add articles you already know", icon: <Upload className="size-3.5" />, run: onIngest },
            ]}
          />
          <SyncPill at={syncedAt} syncing={syncing} onClick={onSync} />
          <Button onClick={onPresent} aria-label="Present Mode" title="Full-screen summary for meetings"><Presentation className="size-3.5" /><span className="hidden 2xl:inline">Present</span></Button>
          <Menu
            label="More"
            iconOnly
            icon={<MoreHorizontal className="size-4" />}
            items={[
              { label: agency ? "Open campaign playbook" : "Open PR playbook", hint: "Opens in your browser. Print or save as PDF.", icon: <FileText className="size-3.5" />, href: playbookHref, newTab: true },
              { label: "Download playbook (Markdown)", hint: "Plain text for Notion, Docs or GitHub", icon: <Download className="size-3.5" />, href: `${playbookHref}&format=md` },
              { label: "Download spreadsheet (CSV)", hint: "Every article and contact", icon: <Download className="size-3.5" />, href: csvHref },
              { label: "Download mail-merge CSV", hint: "Public emails only", icon: <Download className="size-3.5" />, href: mailHref },
              { label: "Integrations", hint: "Slack, calendar, Branly, AI engines", icon: <Plug className="size-3.5" />, run: onIntegrations },
              ...(agency ? [{ label: "API & Branly webhook", hint: "Connect Branly's tracker", icon: <Code2 className="size-3.5" />, run: onApi }] : []),
              ...(onSignOut ? [{ label: "Sign out", hint: "End this session", icon: <LogOut className="size-3.5" />, run: onSignOut }] : []),
              { label: "Keyboard shortcuts", hint: "Press ? any time", icon: <Keyboard className="size-3.5" />, run: onShortcuts },
            ]}
          />
          <div role="group" aria-label="Detail level" className="hidden rounded-lg border border-hairline bg-surface p-0.5 lg:inline-flex">
            {([["Easy", false, "Fewer screens, plain words"], ["Full", true, "Every dashboard and tool"]] as const).map(([label, v, tip]) => (
              <button key={label} onClick={() => onFull(v)} aria-pressed={full === v} title={tip} className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none ${full === v ? "bg-raised text-ink shadow-[0_1px_2px_rgba(0,0,0,0.25)]" : "text-ink2 hover:text-ink"}`}>{label}</button>
            ))}
          </div>
          <ThemeToggle />
        </div>
      </div>
      <div className="px-4 pb-2 sm:hidden"><ModeSwitch value={persona} onChange={onPersona} /></div>
    </header>
  );
}

/** Shows the data is live and how fresh it is. Click to check for new data now. */
function SyncPill({ at, syncing, onClick }: { at: number; syncing: boolean; onClick: () => void }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5_000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.round((Math.max(now, at) - at) / 1000));
  const label = sec < 10 ? "just now" : sec < 60 ? `${sec}s ago` : `${Math.floor(sec / 60)}m ago`;
  return (
    <button onClick={onClick} title="Data refreshes by itself every 15 seconds. Click to check now." aria-label={`Live data, updated ${label}. Check now`} className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-ink2 hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none xl:inline-flex">
      <span className="relative flex size-2"><span className={`absolute inline-flex size-full rounded-full bg-emerald-500 ${syncing ? "animate-ping" : "opacity-60"}`} /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
      Live · {label}
    </button>
  );
}
