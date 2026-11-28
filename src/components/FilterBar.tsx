"use client";

import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { STATUSES } from "@/lib/types";
import type { SortMode } from "@/lib/utils";
import { Segmented, inputCls } from "./ui";

export interface Filters {
  q: string;
  region: "all" | "IN" | "GLOBAL";
  route: "all" | "Editorial" | "Affiliate / Commercial" | "Review Unit";
  status: "all" | (typeof STATUSES)[number];
  sort: SortMode;
  minImpact: number;
  layout: "table" | "kanban";
  detail: boolean;
}

export function FilterBar({ filters, onChange, total, shown }: { filters: Filters; onChange: (f: Filters) => void; total: number; shown: number }) {
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onChange({ ...filters, [k]: v });
  const [more, setMore] = useState(false);
  const active = filters.route !== "all" || filters.status !== "all" || filters.sort !== "impact" || filters.minImpact > 0;
  return (
    <div className="mb-3 mt-5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1 sm:max-w-[260px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink2" />
          <input value={filters.q} onChange={(e) => set("q", e.target.value)} placeholder="Search articles or people" aria-label="Search" className={`${inputCls} pl-8`} />
        </div>
        <Segmented
          value={filters.region}
          onChange={(v) => set("region", v)}
          options={[{ value: "all", label: "All" }, { value: "IN", label: "India" }, { value: "GLOBAL", label: "International" }]}
        />
        <Segmented
          value={filters.layout}
          onChange={(v) => set("layout", v)}
          options={[{ value: "table", label: "List" }, { value: "kanban", label: "Board" }]}
        />
        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="inline-flex h-8 items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 text-[12px] font-medium text-ink2 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
          <SlidersHorizontal className="size-3.5" />More filters{active && <span className="size-1.5 rounded-full bg-brand-solid" />}
        </button>
        <label className="flex items-center gap-1.5 text-[12px] text-ink2" title="Shows freshness, timing and technical tags">
          <input type="checkbox" checked={filters.detail} onChange={(e) => set("detail", e.target.checked)} />Show details
        </label>
        <span className="num ml-auto shrink-0 whitespace-nowrap text-xs tabular-nums text-ink2">{shown} of {total}</span>
      </div>
      {more && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-surface p-2.5">
          <Segmented
            value={filters.route}
            onChange={(v) => set("route", v)}
            options={[{ value: "all", label: "Any route" }, { value: "Editorial", label: "Ask to be added" }, { value: "Affiliate / Commercial", label: "Affiliate or paid" }, { value: "Review Unit", label: "Free sample" }]}
          />
          <Segmented
            value={filters.sort}
            onChange={(v) => set("sort", v)}
            options={[{ value: "impact", label: "Highest priority" }, { value: "status", label: "By status" }, { value: "freshness", label: "Oldest first" }]}
          />
          {filters.minImpact > 0 && (
            <button type="button" onClick={() => set("minImpact", 0)} className="shrink-0 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700" aria-label="Clear priority filter">Priority {filters.minImpact}+ ×</button>
          )}
          <select aria-label="Status filter" value={filters.status} onChange={(e) => set("status", e.target.value as Filters["status"])} className={`${inputCls} w-auto`}>
            <option value="all">Any status</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}
