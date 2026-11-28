"use client";

import type { Brand, Publication } from "@/lib/types";
import { ChevronDown } from "lucide-react";
import { AnatomyTab } from "./AnatomyTab";
import { TeardownTab } from "./TeardownTab";
import { AnswerTab } from "./AnswerTab";
import { TacticsTab } from "./TacticsTab";
import type { AssetFields } from "@/lib/types";

function Fold({ title, hint, children, open }: { title: string; hint: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-xl border border-hairline bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5">
        <span><span className="block text-[13px] font-semibold">{title}</span><span className="block text-[11px] text-ink2">{hint}</span></span>
        <ChevronDown className="size-4 shrink-0 text-ink2 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-hairline p-3">{children}</div>
    </details>
  );
}

/** The deeper analysis, folded so the main tabs stay simple. */
export function MoreInsights({ pub, brand, draft, patch }: { pub: Publication; brand: Brand; draft: AssetFields | null; patch: (p: Partial<AssetFields>) => void }) {
  return (
    <div className="space-y-2">
      <Fold title="What AI would say" hint="Your answer today vs. once this article lists you" open><AnswerTab pub={pub} brand={brand} /></Fold>
      <Fold title="Why rivals are listed here" hint="What the article wants, and your proof for each"><TeardownTab pub={pub} brand={brand} /></Fold>
      <Fold title="Article details" hint="Length, format, freshness"><AnatomyTab pub={pub} blurb={draft?.publicationBlurb ?? ""} /></Fold>
      <Fold title="Advanced tactics" hint="Slots to take over, timing, community, unit economics"><TacticsTab pub={pub} brand={brand} draft={draft} patch={patch} /></Fold>
    </div>
  );
}
