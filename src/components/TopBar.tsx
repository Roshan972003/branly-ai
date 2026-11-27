"use client";

import { ChevronDown, Download, Plus, ShieldCheck } from "lucide-react";
import type { Brand, PersonaMode } from "@/lib/types";
import { Button, Segmented } from "./ui";

export function TopBar({
  brand, persona, onPersona, onBrand, onIngest, onAudit, exportHref,
}: {
  brand: Brand;
  persona: PersonaMode;
  onPersona: (p: PersonaMode) => void;
  onBrand: () => void;
  onIngest: () => void;
  onAudit: () => void;
  exportHref: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="text-[15px] font-semibold tracking-tight">
            Branly<span className="text-brand"> AI</span>
          </span>
          <button
            onClick={onBrand}
            title="Edit brand & voice guide"
            className="flex min-w-0 items-center gap-1.5 rounded-full border border-hairline bg-surface py-1 pl-2 pr-2.5 text-xs font-medium transition-colors hover:bg-black/[0.03]"
          >
            <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
            <span className="truncate">{brand.name}</span>
            <ChevronDown className="size-3 shrink-0 text-ink2" />
          </button>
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
          <a
            href={exportHref}
            download
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-[13px] font-medium transition-colors hover:bg-black/[0.03]"
          >
            <Download className="size-3.5" />
            <span className="hidden lg:inline">Export CSV</span>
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
