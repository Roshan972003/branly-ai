"use client";

import type { AssetFields } from "@/lib/types";
import { inputCls } from "../ui";
import { Block } from "./PitchTab";

type Step = { day: string; title: string; sub: keyof AssetFields; body: keyof AssetFields };
const STEPS: Step[] = [
  { day: "Day 0", title: "Initial pitch", sub: "pitchSubject", body: "pitchBody" },
  { day: "Day 4", title: "Category data / AI visibility benchmark", sub: "followUpDay4Subject", body: "followUpDay4Body" },
  { day: "Day 9", title: "Affiliate / commercial / sample pivot", sub: "followUpDay9Subject", body: "followUpDay9Body" },
];

export function FollowUpTab({ draft, set, commit }: { draft: AssetFields; set: (k: keyof AssetFields, v: string) => void; commit: () => void }) {
  return (
    <ol className="space-y-4">
      {STEPS.map((s, i) => (
        <li key={s.day} className="relative pl-7">
          <span className="absolute left-0 top-1 grid size-5 place-items-center rounded-full bg-brand text-[10px] font-semibold text-white tabular-nums">{i + 1}</span>
          <div className="mb-1.5 text-[13px] font-semibold">
            {s.day} <span className="font-normal text-ink2">· {s.title}</span>
          </div>
          <Block label="Subject" copy={draft[s.sub]}>
            <input className={inputCls} value={draft[s.sub]} onChange={(e) => set(s.sub, e.target.value)} onBlur={commit} aria-label={`${s.day} subject`} />
          </Block>
          <div className="mt-2">
            <Block label="Message" copy={draft[s.body]}>
              <textarea className={`${inputCls} min-h-[180px] leading-relaxed`} value={draft[s.body]} onChange={(e) => set(s.body, e.target.value)} onBlur={commit} aria-label={`${s.day} message`} />
            </Block>
          </div>
        </li>
      ))}
    </ol>
  );
}
