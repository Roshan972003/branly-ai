"use client";

import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** The shared "Step n/2" progress banner used by Add New Brand and Discover More. */
export function StepList({ steps, stage, finished }: { steps: string[]; stage: number; finished: boolean }) {
  return (
    <ol className="mt-4 space-y-2" aria-live="polite">
      {steps.map((s, i) => {
        const done = stage > i || finished;
        const active = stage === i && !finished;
        return (
          <li key={i} className={cn("flex items-center gap-2 text-[13px]", !done && !active && "text-ink2")}>
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold", done ? "bg-emerald-500 text-white" : active ? "bg-brand-solid text-white" : "bg-tint")}>
              {done ? <Check className="size-3" /> : active ? <Loader2 className="size-3 animate-spin" /> : i + 1}
            </span>
            {s}
          </li>
        );
      })}
    </ol>
  );
}
