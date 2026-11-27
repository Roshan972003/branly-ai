"use client";

import type { Brand, PersonaMode, Publication } from "@/lib/types";
import { routeGroup } from "@/lib/utils";

function Card({ label, children, foot }: { label: string; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-hairline bg-surface p-4">
      <h3 className="text-[11px] font-medium uppercase tracking-wide text-ink2">{label}</h3>
      <div className="mt-1.5">{children}</div>
      {foot && <div className="mt-2 text-xs text-ink2">{foot}</div>}
    </section>
  );
}

const Num = ({ children }: { children: React.ReactNode }) => (
  <span className="num text-[26px] font-semibold leading-none tabular-nums tracking-tight">{children}</span>
);

export function KpiStrip({ brand, pubs, persona }: { brand: Brand; pubs: Publication[]; persona: PersonaMode }) {
  const total = pubs.length;
  const missing = pubs.filter((p) => !p.brandMentioned).length;

  const cited = new Map<string, number>();
  pubs.forEach((p) => p.competitorsMentioned.forEach((c) => cited.set(c, (cited.get(c) ?? 0) + 1)));
  const topComp = [...cited.entries()].sort((a, b) => b[1] - a[1])[0];

  const contacts = pubs.flatMap((p) => p.contacts);
  const count = (s: string) => contacts.filter((c) => c.verificationStatus === s).length;
  const verified = count("Verified Public Source");
  const masthead = count("Masthead Confirmed");
  const manual = count("Needs Manual LinkedIn");

  const mix = { Editorial: 0, "Affiliate / Commercial": 0, "Review Unit": 0 };
  pubs.forEach((p) => mix[routeGroup(p.routeType)]++);

  const ready = pubs.filter((p) => p.assets[persona]).length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        label="AI Citation Gap"
        foot={
          topComp
            ? `${topComp[0]} is cited in ${topComp[1]} of ${total}. ${missing} sources can still add ${brand.name.split(" ")[0]}.`
            : `${missing} sources can still add ${brand.name.split(" ")[0]}.`
        }
      >
        <Num>{missing}</Num> <span className="text-sm text-ink2">of {total} cited articles missing {brand.name.split(" ")[0]}</span>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
          <div className="h-full rounded-full bg-amber-500" style={{ width: `${total ? (missing / total) * 100 : 0}%` }} />
        </div>
      </Card>

      <Card
        label="Verified Public Contacts"
        foot={
          <span className="tabular-nums">
            {verified} public source · {masthead} masthead · <span className="text-amber-700">{manual} need LinkedIn</span>
          </span>
        }
      >
        <Num>{verified + masthead}</Num> <span className="text-sm text-ink2">of {contacts.length} verified</span>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
          <div className="bg-emerald-500" style={{ width: `${contacts.length ? (verified / contacts.length) * 100 : 0}%` }} />
          <div className="bg-sky-500" style={{ width: `${contacts.length ? (masthead / contacts.length) * 100 : 0}%` }} />
          <div className="bg-amber-400" style={{ width: `${contacts.length ? (manual / contacts.length) * 100 : 0}%` }} />
        </div>
      </Card>

      <Card label="Entry Route Mix" foot="Editorial · Affiliate / Commercial · Review Unit">
        <div className="flex items-baseline gap-4 tabular-nums">
          <Num>{mix.Editorial}</Num>
          <span className="text-ink2">·</span>
          <Num>{mix["Affiliate / Commercial"]}</Num>
          <span className="text-ink2">·</span>
          <Num>{mix["Review Unit"]}</Num>
        </div>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
          <div className="bg-sky-500" style={{ width: `${total ? (mix.Editorial / total) * 100 : 0}%` }} />
          <div className="bg-amber-500" style={{ width: `${total ? (mix["Affiliate / Commercial"] / total) * 100 : 0}%` }} />
          <div className="bg-indigo-500" style={{ width: `${total ? (mix["Review Unit"] / total) * 100 : 0}%` }} />
        </div>
      </Card>

      <Card label="Outreach Readiness" foot="Each includes Day 0, Day 4 and Day 9 messages">
        <Num>{ready}</Num> <span className="text-sm text-ink2 tabular-nums">tailored pitches &amp; {ready * 3} sequence messages ready</span>
      </Card>
    </div>
  );
}
