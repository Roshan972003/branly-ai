"use client";

import { Check } from "lucide-react";
import type { Brand, PersonaMode, Publication } from "@/lib/types";
import { actionQueue } from "@/lib/queue";
import { lift } from "@/lib/insights";
import { cn } from "@/lib/utils";
import { QueueCard } from "./ActionQueue";
import type { View } from "./Rail";
import type { Stage } from "./drawer/GmailButton";
import { Button } from "./ui";
import { KpiStrip } from "./KpiStrip";
import { ShareBars } from "./ShareBars";
import { PipelineFunnel } from "./PipelineFunnel";
import { LiveCheckCard } from "./LiveCheckCard";
import { Capabilities, type CapActions } from "./Capabilities";

/** The simple front page: where you stand, what to do next, and a four-step checklist. */
export function HomeView({ brand, pubs, persona, onOpen, onView, onSent, onAdd, onDemo, full, onRefresh, caps }: { full: boolean; onRefresh: () => Promise<void>; caps: CapActions; brand: Brand; pubs: Publication[]; persona: PersonaMode; onOpen: (id: string) => void; onView: (v: View) => void; onSent: (id: string, stage: Stage, how: "gmail" | "fallback") => void; onAdd: () => void; onDemo: () => void }) {
  const n = pubs.length;
  const missing = pubs.filter((p) => !p.brandMentioned).length;
  const named = pubs.filter((p) => p.contacts.some((c) => !/^unresolved/i.test(c.fullName))).length;
  const pitched = pubs.filter((p) => p.outreachStatus !== "Ready to Pitch").length;
  const listed = pubs.filter((p) => p.brandMentioned || p.outreachStatus === "Listed").length;
  const next = actionQueue(pubs)[0];
  const clicks = lift(brand, pubs, missing).clicks;

  const steps = [
    { title: "Add the articles AI cites", done: n > 0, note: n ? `${n} articles added` : "Start here", cta: n ? undefined : { label: "Add articles", run: onAdd } },
    { title: "Check who to contact", done: named > 0, note: named ? `${named} articles have a named contact` : "No named contacts yet", cta: { label: "Open Articles", run: () => onView("matrix") } },
    { title: "Send your first pitch", done: pitched > 0, note: pitched ? `${pitched} pitched` : "Nothing sent yet", cta: { label: "Open To-do", run: () => onView("queue") } },
    { title: "Get listed", done: listed > 0, note: listed ? `${listed} listed` : "Not listed anywhere yet", cta: undefined },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <div className={cn("mx-auto space-y-6", full ? "max-w-5xl" : "max-w-3xl")}>
      <header>
        <p className="text-[13px] text-ink2">{persona === "branly_agency" ? `Working for ${brand.name}` : "Your brand"}</p>
        {n === 0 ? (
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Let&apos;s find the articles AI cites for {brand.name}.</h1>
        ) : (
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{brand.name} is missing from <span className="num tabular-nums text-amber-600">{missing}</span> of {n} articles AI cites.</h1>
        )}
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink2">AI assistants recommend products using a few &quot;best of&quot; articles. This tool finds those articles, finds who to email, and writes the pitch.</p>
        <Button size="sm" className="mt-3" onClick={onDemo}>▶ Watch the guided demo</Button>
      </header>

      <section aria-label="Next step">
        <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink2">Your next step</h2>
        {next ? (
          <QueueCard it={next} persona={persona} onOpen={onOpen} onSent={onSent} big />
        ) : n === 0 ? (
          <div className="rounded-2xl border border-dashed border-hairline bg-surface p-6 text-center"><Button variant="primary" onClick={onAdd}>Add articles</Button></div>
        ) : (
          <div className="rounded-2xl border border-hairline bg-surface p-5 text-[14px]">Nothing is due right now. Check <button onClick={() => onView("matrix")} className="font-semibold text-brand underline">Articles</button> for more targets.</div>
        )}
      </section>

      <section aria-label="Progress" className="rounded-2xl border border-hairline bg-surface p-5">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink2">Four steps to get listed</h2>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex items-center gap-3">
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold", s.done ? "bg-emerald-500 text-white" : i === current ? "bg-brand-solid text-white" : "bg-tint text-ink2")}>{s.done ? <Check className="size-4" /> : i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-[14px]", i === current ? "font-semibold" : "font-medium")}>{s.title}</p>
                <p className="text-[12px] text-ink2">{s.note}</p>
              </div>
              {i === current && s.cta && <Button size="sm" variant="primary" onClick={s.cta.run}>{s.cta.label}</Button>}
            </li>
          ))}
        </ol>
      </section>

      {n > 0 && (
        <section aria-label="Numbers" className="grid grid-cols-3 gap-3">
          {[[missing, "articles that do not list you yet"], [pitched, "pitches sent"], [listed, "articles that list you"]].map(([v, t]) => (
            <div key={t as string} className="rounded-2xl border border-hairline bg-surface p-4">
              <p className="num text-3xl font-semibold tabular-nums">{v}</p>
              <p className="mt-1 text-[12px] text-ink2">{t}</p>
            </div>
          ))}
        </section>
      )}
      {n > 0 && brand.visibility && missing > 0 && (
        <p className="text-[12px] text-ink2">If every missing article listed {brand.name}, that could mean roughly <b className="num tabular-nums text-ink">{clicks.toLocaleString("en-IN")}</b> extra shopper clicks a month (an estimate from demo inputs).</p>
      )}
      {full && n > 0 && (
        <>
          <KpiStrip brand={brand} pubs={pubs} persona={persona} />
          <div className="grid gap-4 lg:grid-cols-2">
            <ShareBars brand={brand} />
            <LiveCheckCard brand={brand} onRefresh={onRefresh} />
          </div>
          <PipelineFunnel pubs={pubs} />
        </>
      )}
      {full && <Capabilities a={caps} />}
    </div>
  );
}
