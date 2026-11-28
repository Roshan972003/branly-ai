"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Maximize2, Pencil, X } from "lucide-react";
import type { AssetFields, Brand, PersonaMode, Publication } from "@/lib/types";
import { Badge, Button, CopyButton, ROUTE_TONE, useEscape } from "../ui";
import { cn } from "@/lib/utils";
import { ContactsTab } from "./ContactsTab";
import { AnatomyTab } from "./AnatomyTab";
import { TeardownTab } from "./TeardownTab";
import { AnswerTab } from "./AnswerTab";
import { PitchTab } from "./PitchTab";
import { FollowUpTab } from "./FollowUpTab";
import { TacticsTab } from "./TacticsTab";
import { ReplyTab, type AnalyzeReply } from "./ReplyTab";
import { tableRow } from "@/lib/tactics";
import { GmailButton, type Stage } from "./GmailButton";

const TABS = ["Contacts & Proof", "Article Anatomy", "Teardown", "AI Answer Impact", "Tactics", "Pitch & Blurb", "Follow-ups", "Reply Intelligence"] as const;
type Tab = (typeof TABS)[number];
type Verify = { listed: boolean; message: string; snippet?: string };

const fieldsOf = (a: NonNullable<Publication["assets"][PersonaMode]>): AssetFields => ({
  pitchSubject: a.pitchSubject,
  pitchBody: a.pitchBody,
  publicationBlurb: a.publicationBlurb,
  followUpDay4Subject: a.followUpDay4Subject,
  followUpDay4Body: a.followUpDay4Body,
  followUpDay9Subject: a.followUpDay9Subject,
  followUpDay9Body: a.followUpDay9Body,
});

export interface BenchProps {
  pub: Publication;
  brand: Brand;
  persona: PersonaMode;
  mode: "slide" | "studio";
  onClose?: () => void;
  onExpand?: () => void;
  onSave: (f: AssetFields) => Promise<void>;
  onRegenerate: (angle: number, note?: string) => Promise<{ engine: string; angle: string }>;
  onSent: (stage: Stage, how: "gmail" | "fallback") => void;
  onVerify: () => Promise<Verify>;
  onAnalyze: AnalyzeReply;
}

/** Slide-over version of the workbench. Esc closes it. */
export function Drawer(props: Omit<BenchProps, "mode"> & { onClose: () => void }) {
  useEscape(props.onClose);
  return (
    <div className="fixed inset-0 z-40">
      <div className="anim-fade absolute inset-0 bg-black/40" onClick={props.onClose} />
      <aside role="dialog" aria-label={`${props.pub.name} outreach`} className="anim-slide absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col border-l border-hairline bg-raised shadow-[-12px_0_40px_rgba(0,0,0,0.3)]">
        <Workbench {...props} mode="slide" />
      </aside>
    </div>
  );
}

/** Keeps the selected tab across draft resets (regenerate remounts the inner editor). */
export function Workbench(props: BenchProps) {
  const [tab, setTab] = useState<Tab>("Contacts & Proof");
  const [version, setVersion] = useState(0);
  const asset = props.pub.assets[props.persona];
  return (
    <Inner
      key={`${props.pub.id}:${props.persona}:${version}`}
      {...props}
      tab={tab}
      setTab={setTab}
      initial={asset ? fieldsOf(asset) : null}
      onRegenerate={async (angle, note) => {
        const r = await props.onRegenerate(angle, note);
        setVersion((v) => v + 1);
        return r;
      }}
      onAnalyze={async (text, sender) => {
        const r = await props.onAnalyze(text, sender);
        setVersion((v) => v + 1);
        return r;
      }}
    />
  );
}

function Inner({ pub, brand, persona, mode, onClose, onExpand, onSave, onRegenerate, onSent, onVerify, onAnalyze, tab, setTab, initial }: BenchProps & { tab: Tab; setTab: (t: Tab) => void; initial: AssetFields | null }) {
  const [draft, setDraft] = useState<AssetFields | null>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [verify, setVerify] = useState<{ busy: boolean; res: Verify | null; err: string | null }>({ busy: false, res: null, err: null });
  const last = useRef(initial);
  const live = useRef(initial);
  useEffect(() => { live.current = draft; });

  const save = async (next: AssetFields) => {
    if (JSON.stringify(next) === JSON.stringify(last.current)) return;
    setState("saving");
    try {
      await onSave(next);
      last.current = next;
      setState("saved");
    } catch {
      setState("error");
    }
  };
  const set = (k: keyof AssetFields, v: string) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const commit = () => { if (live.current) void save(live.current); };
  /** Applies several field changes at once and saves them right away. */
  const patch = (p: Partial<AssetFields>) => {
    if (!live.current) return;
    const next = { ...live.current, ...p };
    live.current = next;
    setDraft(next);
    void save(next);
  };

  const check = async () => {
    setVerify({ busy: true, res: null, err: null });
    try {
      setVerify({ busy: false, res: await onVerify(), err: null });
    } catch (e) {
      setVerify({ busy: false, res: null, err: (e as Error).message });
    }
  };

  const needsDraft = tab === "Pitch & Blurb" || tab === "Follow-ups";
  const replies = pub.replyThreads?.length ?? 0;
  return (
    <>
      <header className="shrink-0 border-b border-hairline px-5 pb-0 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold">{pub.name}</h2>
              <Badge>{pub.region}</Badge>
              <Badge tone={ROUTE_TONE[pub.routeType]}>{pub.routeType}</Badge>
            </div>
            <a href={pub.articleUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-start gap-1 text-[12px] text-brand hover:underline">
              <span className="line-clamp-2">{pub.articleTitle}</span>
              <ExternalLink className="mt-0.5 size-3 shrink-0" />
            </a>
            <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-brand/40 bg-tint px-2.5 py-1 text-[11px] font-medium" aria-live="polite">
              <Pencil className="size-3 shrink-0 text-brand" />
              <span className="truncate">
                {persona === "branly_agency"
                  ? "Sending as: AI Visibility & Media Desk · Branly AI (outreach@branly.ai)"
                  : `Sending Direct as: Brand Partnerships & PR Team · ${brand.name} (press@${brand.domain})`}
              </span>
            </p>
          </div>
          {mode === "slide" && (
            <div className="flex shrink-0 gap-1">
              {onExpand && (
                <Button variant="ghost" size="sm" aria-label="Open in full-screen drafting studio" onClick={onExpand} className="w-7 px-0"><Maximize2 className="size-4" /></Button>
              )}
              <Button variant="ghost" size="sm" aria-label="Close (Esc)" onClick={onClose} className="w-7 px-0"><X className="size-4" /></Button>
            </div>
          )}
        </div>
        <nav role="tablist" aria-label="Publication workbench" className="-mb-px mt-3 flex gap-4 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
                tab === t ? "border-brand text-ink" : "border-transparent text-ink2 hover:text-ink",
              )}
            >
              {t}{t === "Reply Intelligence" && replies > 0 && <span className="num ml-1.5 rounded-full bg-emerald-500 px-1.5 text-[10px] font-semibold text-white">{replies}</span>}
            </button>
          ))}
        </nav>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {tab === "Contacts & Proof" && <ContactsTab pub={pub} />}
        {tab === "Article Anatomy" && <AnatomyTab pub={pub} blurb={draft?.publicationBlurb ?? ""} />}
        {tab === "Teardown" && <TeardownTab pub={pub} brand={brand} />}
        {tab === "AI Answer Impact" && <AnswerTab pub={pub} brand={brand} />}
        {tab === "Tactics" && <TacticsTab pub={pub} brand={brand} draft={draft} patch={patch} />}
        {tab === "Reply Intelligence" && <ReplyTab pub={pub} brand={brand} persona={persona} onAnalyze={onAnalyze} goTo={() => setTab("Follow-ups")} />}
        {needsDraft && !draft && <p className="text-sm text-ink2">No drafts for this persona yet.</p>}
        {needsDraft && draft && (
          <>
            <p className={cn("mb-3 h-4 text-right text-[11px]", state === "error" ? "text-red-600" : "text-ink2")} aria-live="polite">
              {state === "saving" && "Saving…"}
              {state === "saved" && "Saved"}
              {state === "error" && "Could not save. Check connection and try again."}
            </p>
            {tab === "Pitch & Blurb" ? (
              <PitchTab pub={pub} brand={brand} persona={persona} draft={draft} set={set} commit={commit} patch={patch} onRegenerate={onRegenerate} />
            ) : (
              <FollowUpTab pub={pub} brand={brand} persona={persona} draft={draft} set={set} commit={commit} onSent={onSent} />
            )}
          </>
        )}
      </div>

      <footer className="shrink-0 border-t border-hairline bg-surface px-5 py-3">
        {(verify.res || verify.err) && (
          <p role="status" className={cn("mb-2 rounded-lg px-2.5 py-1.5 text-[12px]", verify.err ? "bg-red-50 text-red-700" : verify.res?.listed ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900")}>
            {verify.err ?? verify.res?.message}
            {verify.res?.snippet && <span className="mt-0.5 block text-[11px] opacity-80">…{verify.res.snippet}…</span>}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {draft && (
            <>
              <CopyButton text={`Subject: ${draft.pitchSubject}\n\n${draft.pitchBody}`} label="Copy Pitch" />
              <GmailButton pub={pub} subject={draft.pitchSubject} body={draft.pitchBody} stage="day0" onSent={onSent} />
              <CopyButton text={tableRow(brand, pub).row} label="Copy Table Row" />
            </>
          )}
          {!pub.brandMentioned && (
            <Button size="sm" onClick={check} disabled={verify.busy} className="sm:ml-auto">{verify.busy ? "Checking…" : "Verify Live Listing"}</Button>
          )}
        </div>
      </footer>
    </>
  );
}
