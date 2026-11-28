"use client";

import { useState, useSyncExternalStore } from "react";
import { BarChart3, BookUser, ChevronDown, ChevronsLeft, ChevronsRight, Home, LayoutGrid, ListChecks, PenLine, Radar, ShieldCheck, Swords, Vault, Wallet, Wrench } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export type View = "about" | "home" | "matrix" | "queue" | "insights" | "studio" | "warroom" | "audit" | "vault" | "directory";
type Item = { id: View; label: string; short: string; hint: string; icon: typeof LayoutGrid };

export const ABOUT: Item = { id: "about", label: "Project & cost", short: "Cost", hint: "Tech used and what it costs", icon: Wallet };
/** The four screens most people need. */
export const MAIN_VIEWS: Item[] = [
  { id: "home", label: "Home", short: "Home", hint: "Your summary and next step", icon: Home },
  { id: "matrix", label: "Articles", short: "Articles", hint: "Every article AI cites, and your status in each", icon: LayoutGrid },
  { id: "queue", label: "To-do", short: "To-do", hint: "What to send next", icon: ListChecks },
  { id: "insights", label: "AI insights", short: "Insights", hint: "How AI answers see your brand", icon: BarChart3 },
];
/** Extra tools, tucked under "More tools". */
export const MORE_AGENCY: Item[] = [
  { id: "studio", label: "Write pitches", short: "Write", hint: "Full-screen pitch editor", icon: PenLine },
  { id: "warroom", label: "Rivals", short: "Rivals", hint: "Which rival holds which spot", icon: Swords },
  { id: "audit", label: "Contact proof", short: "Proof", hint: "Where every contact came from", icon: ShieldCheck },
  ABOUT,
];
export const MORE_DIRECT: Item[] = [
  { id: "studio", label: "Write pitches", short: "Write", hint: "Full-screen pitch editor", icon: PenLine },
  { id: "vault", label: "Press kit", short: "Press kit", hint: "Verified facts to copy", icon: Vault },
  { id: "directory", label: "Editors", short: "Editors", hint: "Every named editor and writer", icon: BookUser },
  ABOUT,
];
export const moreFor = (p: PersonaMode) => (p === "branly_agency" ? MORE_AGENCY : MORE_DIRECT);
export const viewsFor = (p: PersonaMode) => [...MAIN_VIEWS, ...moreFor(p)];

const subscribe = (cb: () => void) => {
  window.addEventListener("branly-rail", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("branly-rail", cb); window.removeEventListener("storage", cb); };
};
const readCollapsed = () => {
  try { return localStorage.getItem("branly-rail") === "1"; } catch { return false; }
};

export function Rail({ view, onView, persona, brand, badges = {}, full = false }: {
  full?: boolean; view: View; onView: (v: View) => void; persona: PersonaMode; brand: Brand; badges?: Partial<Record<View, number>> }) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const more = moreFor(persona);
  const [openMore, setOpenMore] = useState(false);
  const moreActive = more.some((m) => m.id === view) || full;
  const agency = persona === "branly_agency";
  const toggle = () => {
    try { localStorage.setItem("branly-rail", collapsed ? "0" : "1"); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("branly-rail"));
  };
  const btn = (v: Item) => (
    <li key={v.id}>
      <button
        onClick={() => onView(v.id)}
        aria-current={view === v.id ? "page" : undefined}
        aria-label={v.label}
        title={`${v.label}: ${v.hint}`}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
          view === v.id ? "bg-tint text-ink" : "text-ink2 hover:bg-tint hover:text-ink",
          collapsed && "justify-center px-0",
        )}
      >
        <v.icon className={cn("size-4 shrink-0", view === v.id && "text-brand")} />
        {!collapsed && <span className="truncate">{v.label}</span>}
        {!collapsed && !!badges[v.id] && <span className="num ml-auto rounded-full bg-brand-solid px-1.5 text-[10px] font-semibold tabular-nums text-white">{badges[v.id]}</span>}
      </button>
    </li>
  );
  return (
    <>
      <nav aria-label="Workspace views" className={cn("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-hairline bg-surface/60 py-3 backdrop-blur-md transition-[width] md:flex", collapsed ? "w-14" : "w-52")}>
        <div className={cn("mb-4 flex items-center px-3", collapsed ? "justify-center" : "justify-between")}>
          {!collapsed && (
            agency
              ? <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold tracking-tight"><Radar className="size-4 text-brand" />Branly<span className="text-brand">AI</span></span>
              : <span className="truncate text-[15px] font-semibold tracking-tight">{brand.name}</span>
          )}
          <button onClick={toggle} aria-label={collapsed ? "Expand menu" : "Collapse menu"} aria-expanded={!collapsed} className="grid size-7 place-items-center rounded-md text-ink2 hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
        <ul className="space-y-1 px-2">{MAIN_VIEWS.map(btn)}</ul>
        <div className="mt-4 px-2">
          <button
            onClick={() => setOpenMore((o) => !o)}
            aria-expanded={openMore || moreActive}
            aria-label="More tools"
            title="More tools"
            className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-ink2 hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none", collapsed && "justify-center px-0")}
          >
            <Wrench className="size-4 shrink-0" />
            {!collapsed && <><span className="flex-1">More tools</span><ChevronDown className={cn("size-3.5 transition-transform", (openMore || moreActive) && "rotate-180")} /></>}
          </button>
          {(openMore || moreActive) && <ul className="mt-1 space-y-1">{more.map(btn)}</ul>}
        </div>
        {!collapsed && <p className="mt-auto px-4 text-[10px] leading-relaxed text-ink2">{agency ? <>Powered by Branly AI.<br />Be seen. Be chosen.</> : <>Powered by Branly AI.<br />Your PR and partnerships desk.</>}</p>}
      </nav>
      <nav aria-label="Workspace views" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-surface/95 backdrop-blur-md md:hidden">
        {[...MAIN_VIEWS, ...(moreActive ? more.filter((m) => m.id === view) : [])].map((v) => (
          <button key={v.id} onClick={() => onView(v.id)} aria-label={v.label} aria-current={view === v.id ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium", view === v.id ? "text-brand" : "text-ink2")}>
            <v.icon className="size-5" />
            <span className="truncate">{v.short}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
