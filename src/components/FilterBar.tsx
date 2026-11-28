"use client";

import { Search } from "lucide-react";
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
}

export function FilterBar({ filters, onChange, total, shown }: { filters: Filters; onChange: (f: Filters) => void; total: number; shown: number }) {
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onChange({ ...filters, [k]: v });
  return (
    <div className="mb-3 mt-5 flex flex-wrap items-center gap-2 2xl:flex-nowrap">
      <div className="relative min-w-[180px] flex-1 sm:max-w-[240px]">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink2" />
        <input
          value={filters.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="Search publication, author, competitor"
          aria-label="Search"
          className={`${inputCls} pl-8`}
        />
      </div>
      <Segmented
        value={filters.region}
        onChange={(v) => set("region", v)}
        options={[
          { value: "all", label: "All" },
          { value: "IN", label: "India (IN)" },
          { value: "GLOBAL", label: "International" },
        ]}
      />
      <Segmented
        value={filters.route}
        onChange={(v) => set("route", v)}
        options={[
          { value: "all", label: "All routes" },
          { value: "Editorial", label: "Editorial" },
          { value: "Affiliate / Commercial", label: "Affiliate / Commercial" },
          { value: "Review Unit", label: "Review" },
        ]}
      />
      <Segmented
        value={filters.layout}
        onChange={(v) => set("layout", v)}
        options={[
          { value: "table", label: "Matrix Table" },
          { value: "kanban", label: "Kanban Board" },
        ]}
      />
      <Segmented
        value={filters.sort}
        onChange={(v) => set("sort", v)}
        options={[
          { value: "impact", label: "Highest Impact" },
          { value: "status", label: "Status" },
          { value: "freshness", label: "Freshness" },
        ]}
      />
      {filters.minImpact > 0 && (
        <button type="button" onClick={() => set("minImpact", 0)} className="shrink-0 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700" aria-label="Clear impact filter">
          Impact {filters.minImpact}+ ×
        </button>
      )}
      <select
        aria-label="Status filter"
        value={filters.status}
        onChange={(e) => set("status", e.target.value as Filters["status"])}
        className={`${inputCls} ml-auto w-auto shrink-0`}
      >
        <option value="all">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-ink2">
        {shown} of {total}
      </span>
    </div>
  );
}
