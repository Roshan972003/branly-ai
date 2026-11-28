"use client";

import type { AssetFields, Brand, PersonaMode, Publication } from "@/lib/types";
import { linkedinPack } from "@/lib/tactics";
import { CopyButton } from "../ui";
import { inputCls } from "../ui";
import { Block } from "./PitchTab";
import { GmailButton, type Stage } from "./GmailButton";

type Step = { stage: Stage; day: string; title: string; sub: keyof AssetFields; body: keyof AssetFields };
const STEPS: Step[] = [
  { stage: "day0", day: "Day 0", title: "Initial pitch", sub: "pitchSubject", body: "pitchBody" },
  { stage: "day4", day: "Day 4", title: "Category data / AI visibility benchmark", sub: "followUpDay4Subject", body: "followUpDay4Body" },
  { stage: "day9", day: "Day 9", title: "Affiliate / commercial / sample pivot", sub: "followUpDay9Subject", body: "followUpDay9Body" },
];

export function FollowUpTab({ pub, brand, persona, draft, set, commit, onSent }: { pub: Publication; brand: Brand; persona: PersonaMode; draft: AssetFields; set: (k: keyof AssetFields, v: string) => void; commit: () => void; onSent: (stage: Stage, how: "gmail" | "fallback") => void }) {
  return (
    <>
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
    <section className="mt-6" aria-label="LinkedIn channel">
      <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">LinkedIn note &amp; follow-up DM (280 characters)</h3>
      <p className="mb-2 mt-0.5 text-[11px] text-ink2">For contacts with no public email. Nothing is sent from here.</p>
      <ul className="space-y-3">
        {pub.contacts.map((c) => {
          const k = linkedinPack(brand, pub, c, persona);
          return (
            <li key={c.id} className="rounded-xl border border-hairline bg-surface p-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="min-w-0 truncate font-medium">{c.fullName.replace(/^Unresolved:\s*/i, "")} <span className="font-normal text-ink2">· {c.roleCategory}</span></span>
                {c.linkedinUrl && <a href={c.linkedinUrl} target="_blank" rel="noreferrer" className="shrink-0 text-[11px] text-brand hover:underline">Open LinkedIn</a>}
              </div>
              <div className="mt-2 flex items-start justify-between gap-2"><p className="text-[12px] leading-relaxed">{k.note}</p><CopyButton text={k.note} label="Copy note" /></div>
              <p className="num mt-0.5 text-[10px] tabular-nums text-ink2">{k.note.length}/280</p>
              <div className="mt-2 flex items-start justify-between gap-2 border-t border-hairline pt-2"><p className="text-[12px] leading-relaxed text-ink2">{k.dm}</p><CopyButton text={k.dm} label="Copy DM" /></div>
            </li>
          );
        })}
      </ul>
    </section>
    </>
  );
}
