"use client";

import type { AssetFields, Publication } from "@/lib/types";
import { inputCls } from "../ui";
import { Block } from "./PitchTab";
import { GmailButton, type Stage } from "./GmailButton";

type Step = { stage: Stage; day: string; title: string; sub: keyof AssetFields; body: keyof AssetFields };
const STEPS: Step[] = [
  { stage: "day0", day: "Day 0", title: "Initial pitch", sub: "pitchSubject", body: "pitchBody" },
  { stage: "day4", day: "Day 4", title: "Category data / AI visibility benchmark", sub: "followUpDay4Subject", body: "followUpDay4Body" },
  { stage: "day9", day: "Day 9", title: "Affiliate / commercial / sample pivot", sub: "followUpDay9Subject", body: "followUpDay9Body" },
];

export function FollowUpTab({ pub, draft, set, commit, onSent }: { pub: Publication; draft: AssetFields; set: (k: keyof AssetFields, v: string) => void; commit: () => void; onSent: (stage: Stage, how: "gmail" | "fallback") => void }) {
  return (
    <ol className="space-y-4">
      {STEPS.map((s, i) => (
        <li key={s.day} className="relative pl-7">
          <span className="absolute left-0 top-1 grid size-5 place-items-center rounded-full bg-brand-solid text-[10px] font-semibold text-white tabular-nums">{i + 1}</span>
          <div className="mb-1.5 text-[13px] font-semibold">
            {s.day} <span className="font-normal text-ink2">· {s.title}</span>
          </div>
          <Block label="Subject" copy={draft[s.sub]}>
            <input className={inputCls} value={draft[s.sub]} onChange={(e) => set(s.sub, e.target.value)} onBlur={commit} aria-label={`${s.day} subject`} />
          </Block>
          <div className="mt-2">
            <Block label="Message" copy={draft[s.body]} action={<GmailButton pub={pub} subject={draft[s.sub]} body={draft[s.body]} stage={s.stage} onSent={onSent} />}>
              <textarea className={`${inputCls} min-h-[180px] leading-relaxed`} value={draft[s.body]} onChange={(e) => set(s.body, e.target.value)} onBlur={commit} aria-label={`${s.day} message`} />
            </Block>
          </div>
        </li>
      ))}
    </ol>
  );
}
