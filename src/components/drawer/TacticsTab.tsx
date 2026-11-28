"use client";

import { useState } from "react";
import type { AssetFields, Brand, Publication } from "@/lib/types";
import { archetype, engineBias, fanOut, redditLine, subreddits, takeoverSlot, timing, TOP30, slots, unitEconomics } from "@/lib/tactics";
import { applyHook } from "@/lib/copy";
import { cn } from "@/lib/utils";
import { Badge, Button, inputCls } from "../ui";
import { notify } from "@/lib/notify";

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-hairline bg-surface p-3">
    <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ink2">{title}</h3>
    {children}
  </section>
);

export function slotHook(brand: Brand, pub: Publication) {
  const t = takeoverSlot(pub, brand);
  const proof = (brand.valueProps[0] ?? "").replace(/\.$/, "");
  return { slot: t, subject: `${t.slot} slot in "${pub.articleTitle.slice(0, 48)}": ${brand.name}`, hook: `"${pub.articleTitle}" gives ${t.slot} to ${t.holder ?? "a rival"}. ${t.reason} ${proof}.` };
}

export function TacticsTab({ pub, brand, draft, patch }: { pub: Publication; brand: Brand; draft: AssetFields | null; patch: (p: Partial<AssetFields>) => void }) {
  const bias = engineBias(pub);
  const tm = timing(pub);
  const arch = archetype(pub);
  const sl = slotHook(brand, pub);
  const subs = subreddits(brand);
  const commercial = pub.routeType === "Review Sample" || pub.routeType === "Affiliate Program" || pub.routeType === "Sponsored Placement";
  const [clicks, setClicks] = useState(400);
  const [conv, setConv] = useState(2);
  const eco = unitEconomics(brand, clicks, conv);
  const fmt = (n: number) => `${eco.sym}${Math.round(n).toLocaleString("en-IN")}`;
  const sub = subs[0];
  const echoed = !!draft && !!sub && draft.pitchBody.includes(redditLine(brand));

  return (
    <div className="space-y-3">
      <Card title="Engine bias, fan-out & timing">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="blue">{bias.label}</Badge>
          <Badge tone={tm.tone === "amber" ? "amber" : tm.tone === "violet" ? "indigo" : tm.tone === "cyan" ? "blue" : "neutral"}>{tm.label}</Badge>
        </div>
        <p className="mt-2 text-[11px] text-ink2">Sub-prompts this article answers:</p>
        <div className="mt-1 flex flex-wrap gap-1">{fanOut(pub).map((f) => <Badge key={f}>{f}</Badge>)}</div>
        <p className="mt-2 text-[10px] text-ink2">Heuristic from the article&apos;s format, route and dates. Not a measurement.</p>
      </Card>

      <Card title="Competitor slot takeover battlecard">
        <ul className="space-y-1 text-[12px]">
          {slots(pub).map((s) => (
            <li key={s.slot} className={cn("flex justify-between rounded-md px-2 py-1", s.slot === sl.slot.slot && "bg-amber-50")}>
              <span className="text-ink2">{s.slot}</span><b>{s.holder ?? "—"}</b>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px]">Weakest slot to displace: <b>{sl.slot.slot}</b>{sl.slot.holder ? <> held by <b>{sl.slot.holder}</b></> : ""}. {sl.slot.reason}</p>
        <Button size="sm" className="mt-2" disabled={!draft} onClick={() => { if (!draft) return; patch({ pitchSubject: sl.subject, pitchBody: applyHook(draft.pitchBody, sl.hook, null) }); notify("Slot takeover angle applied to the pitch"); }}>
          Apply Slot Takeover Angle
        </Button>
        <p className="mt-2 text-[10px] text-ink2">Slots are inferred from the order competitors appear. Confirm on the live page.</p>
      </Card>

      <Card title="Top-30% lead placement">
        <p className="text-[12px]">{TOP30} Ask for a spot in the Quick Picks or summary box.</p>
        <p className="mt-1 text-[10px] text-ink2">Industry anchor as supplied by the Branly team. The one-click hook is in the Pitch &amp; Blurb tab.</p>
      </Card>

      <Card title="Journalist beat & psychology">
        <p className="text-[13px] font-semibold">{arch.name}</p>
        <p className="mt-0.5 text-[12px] text-ink2">{arch.tip}</p>
      </Card>

      <Card title="Reddit & community co-citation echo">
        {sub ? (
          <>
            <p className="text-[12px]">Matching community: <b>{subs.join(", ")}</b>. Reader demand there supports a listing.</p>
            <label className="mt-2 flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={echoed} disabled={!draft} onChange={(e) => {
                if (!draft) return;
                const line = redditLine(brand);
                const parts = draft.pitchBody.split("\n\n");
                const next = e.target.checked ? [...parts.slice(0, 3), line, ...parts.slice(3)] : parts.filter((x) => x !== line);
                patch({ pitchBody: next.join("\n\n") });
              }} />
              Cite Reader Consensus
            </label>
            <p className="mt-1 text-[10px] text-ink2">Adds one line with a placeholder. Paste a real thread link before sending. No URL is invented.</p>
          </>
        ) : <p className="text-[12px] text-ink2">No matching community mapped for this category.</p>}
      </Card>

      <Card title="Sample & affiliate unit economics">
        {commercial ? (
          <>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-ink2">
              <label>Monthly referral clicks<input type="number" min={0} className={cn(inputCls, "mt-1 num")} value={clicks} onChange={(e) => setClicks(Math.max(0, +e.target.value))} /></label>
              <label>Conversion %<input type="number" min={0} step={0.1} className={cn(inputCls, "mt-1 num")} value={conv} onChange={(e) => setConv(Math.max(0, +e.target.value))} /></label>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
              {[["Orders / month", Math.round(eco.orders).toLocaleString("en-IN")], ["Revenue / month", fmt(eco.revenue)], ["Affiliate payout 8–12%", `${fmt(eco.payoutLo)}–${fmt(eco.payoutHi)}`], ["Sample unit cost (35% of price)", fmt(eco.sampleCost)], ["Paid CAC benchmark (25% of price)", fmt(eco.paidCac)], ["Avg order value", eco.aov ? fmt(eco.aov) : "n/a"]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-tint p-2"><dt className="text-[10px] text-ink2">{k}</dt><dd className="num font-semibold tabular-nums">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-2 text-[10px] text-ink2">Clicks, conversion, the 35% sample cost and 25% CAC are editable assumptions, not data. Price comes from the brand&apos;s first proof point.</p>
          </>
        ) : <p className="text-[12px] text-ink2">Shown for review-sample and commercial routes.</p>}
      </Card>
    </div>
  );
}
