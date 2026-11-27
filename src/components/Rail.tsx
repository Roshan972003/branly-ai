"use client";

import { useSyncExternalStore } from "react";
import { BarChart3, ChevronsLeft, ChevronsRight, LayoutGrid, PenLine, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type View = "matrix" | "insights" | "studio" | "audit";
export const VIEWS: { id: View; label: string; icon: typeof LayoutGrid }[] = [
  { id: "matrix", label: "Outreach Matrix", icon: LayoutGrid },
  { id: "insights", label: "AI Visibility & Insights", icon: BarChart3 },
  { id: "studio", label: "Full-Screen Drafting Studio", icon: PenLine },
  { id: "audit", label: "Accuracy & Provenance Audit", icon: ShieldCheck },
];

const subscribe = (cb: () => void) => {
  window.addEventListener("branly-rail", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("branly-rail", cb); window.removeEventListener("storage", cb); };
};
const readCollapsed = () => {
  try { return localStorage.getItem("branly-rail") === "1"; } catch { return false; }
};

const SHORT: Record<View, string> = { matrix: "Matrix", insights: "Insights", studio: "Studio", audit: "Audit" };

export function Rail({ view, onView }: { view: View; onView: (v: View) => void }) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const toggle = () => {
    try { localStorage.setItem("branly-rail", collapsed ? "0" : "1"); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event("branly-rail"));
  };
  return (
    <>
      <nav aria-label="Workspace views" className={cn("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-hairline bg-surface/60 py-3 backdrop-blur-md transition-[width] md:flex", collapsed ? "w-14" : "w-56")}>
        <div className={cn("mb-4 flex items-center px-3", collapsed ? "justify-center" : "justify-between")}>
          {!collapsed && <span className="text-[15px] font-semibold tracking-tight">Branly<span className="text-brand"> AI</span></span>}
          <button onClick={toggle} aria-label={collapsed ? "Expand rail" : "Collapse rail"} aria-expanded={!collapsed} className="grid size-7 place-items-center rounded-md text-ink2 hover:bg-tint hover:text-ink">
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
        <ul className="space-y-1 px-2">
          {VIEWS.map((v) => (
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
              </button>
            </li>
          ))}
        </ul>
        {!collapsed && <p className="mt-auto px-4 text-[10px] leading-relaxed text-ink2">Signal Over Noise.<br />Be seen. Be chosen.</p>}
      </nav>
      <nav aria-label="Workspace views" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-surface/95 backdrop-blur-md md:hidden">
        {VIEWS.map((v) => (
          <button key={v.id} onClick={() => onView(v.id)} aria-label={v.label} aria-current={view === v.id ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium", view === v.id ? "text-brand" : "text-ink2")}>
            <v.icon className="size-5" />
            <span className="truncate">{SHORT[v.id]}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
