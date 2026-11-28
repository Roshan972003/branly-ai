"use client";

import { Building2, Radar } from "lucide-react";
import type { PersonaMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const OPTS = [
  { value: "branly_agency" as const, label: "Branly AI Desk", icon: Radar },
  { value: "brand_direct" as const, label: "Client Direct", icon: Building2 },
];

/** The dual-mode switch: agency telemetry vs the client's in-house PR desk. */
export function ModeSwitch({ value, onChange, className, compact }: { value: PersonaMode; onChange: (p: PersonaMode) => void; className?: string; compact?: boolean }) {
  return (
    <div role="tablist" aria-label="Workspace mode" className={cn("inline-flex rounded-xl border border-hairline bg-surface p-0.5", className)}>
      {OPTS.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-label={o.label}
            aria-selected={on}
            title={o.value === "branly_agency" ? "Agency view: you work for the brand" : "Brand view: you are the brand's own PR team"}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-[13px] font-semibold transition-all focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none active:scale-[0.97]",
              on ? "bg-brand-solid text-white shadow-[0_2px_10px_-2px_var(--c-brand-solid)]" : "text-ink2 hover:text-ink",
            )}
          >
            <o.icon className="size-4" />
            <span className={compact ? "hidden xl:inline" : undefined}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
