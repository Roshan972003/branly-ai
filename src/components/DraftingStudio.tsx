"use client";

import type { Brand, Publication } from "@/lib/types";
import { cn, impactScore } from "@/lib/utils";
import { Workbench, type BenchProps } from "./drawer/Drawer";
import { Badge, Monogram } from "./ui";

/** Full-screen two-pane workbench: publication list on the left, the same editor as the drawer on the right. */
export function DraftingStudio({ pubs, selectedId, onSelect, brand, ...bench }: { pubs: Publication[]; selectedId: string | null; onSelect: (id: string) => void; brand: Brand } & Omit<BenchProps, "pub" | "mode" | "brand">) {
  const pub = pubs.find((p) => p.id === selectedId) ?? pubs[0];
  if (!pub) return <p className="rounded-2xl border border-hairline bg-surface p-10 text-center text-sm text-ink2">No publications for this brand yet.</p>;
  return (
    <div className="grid h-[calc(100vh-7.5rem)] min-h-[520px] gap-3 lg:grid-cols-[280px_1fr]">
      <ul aria-label="Publications" className="min-h-0 space-y-1 overflow-y-auto rounded-2xl border border-hairline bg-surface p-2">
        {pubs.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => onSelect(p.id)}
              aria-current={p.id === pub.id ? "true" : undefined}
              className={cn("flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none", p.id === pub.id ? "bg-tint" : "hover:bg-tint")}
            >
              <Monogram name={p.name} className="size-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="block truncate text-[11px] text-ink2">{p.outreachStatus}</span>
              </span>
              <Badge tone="indigo" className="tabular-nums num">{impactScore(p)}</Badge>
            </button>
          </li>
        ))}
      </ul>
      <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-hairline bg-raised">
        <Workbench key={pub.id} {...bench} brand={brand} pub={pub} mode="studio" />
      </section>
    </div>
  );
}
