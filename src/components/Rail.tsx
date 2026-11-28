"use client";

import { useSyncExternalStore } from "react";
import { BarChart3, BookUser, ChevronsLeft, ChevronsRight, LayoutGrid, ListChecks, PenLine, Radar, ShieldCheck, Swords, Vault } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export type View = "matrix" | "queue" | "insights" | "studio" | "warroom" | "audit" | "vault" | "directory";
type Item = { id: View; label: string; short: string; icon: typeof LayoutGrid };

export const AGENCY_VIEWS: Item[] = [
  { id: "matrix", label: "Outreach Matrix", short: "Matrix", icon: LayoutGrid },
  { id: "queue", label: "Action Queue", short: "Queue", icon: ListChecks },
  { id: "insights", label: "AI Citation Constellation", short: "Insights", icon: BarChart3 },
  { id: "studio", label: "Full-Screen Drafting Studio", short: "Studio", icon: PenLine },
  { id: "warroom", label: "Competitor War Room", short: "War Room", icon: Swords },
  { id: "audit", label: "Provenance & Accuracy Ledger", short: "Ledger", icon: ShieldCheck },
];
export const DIRECT_VIEWS: Item[] = [
  { id: "matrix", label: "Media & PR Pipeline", short: "Pipeline", icon: LayoutGrid },
  { id: "queue", label: "Action Queue", short: "Queue", icon: ListChecks },
  { id: "insights", label: "AI Search Visibility", short: "Visibility", icon: BarChart3 },
  { id: "studio", label: "Direct Pitch Studio", short: "Studio", icon: PenLine },
  { id: "vault", label: "Brand Press Kit & Proof Vault", short: "Press Kit", icon: Vault },
  { id: "directory", label: "Verified Editor Directory", short: "Editors", icon: BookUser },
];
export const viewsFor = (p: PersonaMode) => (p === "branly_agency" ? AGENCY_VIEWS : DIRECT_VIEWS);

const subscribe = (cb: () => void) => {
  window.addEventListener("branly-rail", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("branly-rail", cb); window.removeEventListener("storage", cb); };
};
const readCollapsed = () => {
  try { return localStorage.getItem("branly-rail") === "1"; } catch { return false; }
};

export function Rail({ view, onView, persona, brand, badges = {} }: { view: View; onView: (v: View) => void; persona: PersonaMode; brand: Brand; badges?: Partial<Record<View, number>> }) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const items = viewsFor(persona);
  const agency = persona === "branly_agency";
  const toggle = () => {
    try { localStorage.setItem("branly-rail", collapsed ? "0" : "1"); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("branly-rail"));
  };
  return (
    <>
      <nav aria-label="Workspace views" className={cn("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-hairline bg-surface/60 py-3 backdrop-blur-md transition-[width] md:flex", collapsed ? "w-14" : "w-56")}>
        <div className={cn("mb-4 flex items-center px-3", collapsed ? "justify-center" : "justify-between")}>
          {!collapsed && (
            agency
              ? <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold tracking-tight"><Radar className="size-4 text-brand" />Branly<span className="text-brand">AI</span></span>
              : <span className="truncate text-[15px] font-semibold tracking-tight">{brand.name}</span>
          )}
          <button onClick={toggle} aria-label={collapsed ? "Expand rail" : "Collapse rail"} aria-expanded={!collapsed} className="grid size-7 place-items-center rounded-md text-ink2 hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
        <ul className="space-y-1 px-2">
          {items.map((v) => (
            <li key={v.id}>
              <button
                onClick={() => onView(v.id)}
                aria-current={view === v.id ? "page" : undefined}
                aria-label={v.label}
                title={v.label}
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
          ))}
        </ul>
        {!collapsed && <p className="mt-auto px-4 text-[10px] leading-relaxed text-ink2">{agency ? <>Signal Over Noise.<br />Be seen. Be chosen.</> : <>Powered by Branly AI.<br />Your PR &amp; partnerships desk.</>}</p>}
      </nav>
      <nav aria-label="Workspace views" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-surface/95 backdrop-blur-md md:hidden">
        {items.map((v) => (
          <button key={v.id} onClick={() => onView(v.id)} aria-label={v.label} aria-current={view === v.id ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium", view === v.id ? "text-brand" : "text-ink2")}>
            <v.icon className="size-5" />
            <span className="truncate">{v.short}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
