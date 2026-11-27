"use client";

import { useRef, useState } from "react";
import { ExternalLink, Pencil, X } from "lucide-react";
import type { AssetFields, Brand, PersonaMode, Publication } from "@/lib/types";
import { Badge, Button, ROUTE_TONE, useEscape } from "../ui";
import { cn } from "@/lib/utils";
import { ContactsTab } from "./ContactsTab";
import { AnatomyTab } from "./AnatomyTab";
import { PitchTab } from "./PitchTab";
import { FollowUpTab } from "./FollowUpTab";
import { AnswerTab } from "./AnswerTab";
import type { Stage } from "./GmailButton";

const TABS = ["Contacts & Proof", "Article Anatomy", "AI Answer Impact", "Pitch & Blurb", "Follow-ups"] as const;

const fieldsOf = (a: NonNullable<Publication["assets"][PersonaMode]>): AssetFields => ({
  pitchSubject: a.pitchSubject,
  pitchBody: a.pitchBody,
  publicationBlurb: a.publicationBlurb,
  followUpDay4Subject: a.followUpDay4Subject,
  followUpDay4Body: a.followUpDay4Body,
  followUpDay9Subject: a.followUpDay9Subject,
  followUpDay9Body: a.followUpDay9Body,
});

export function Drawer({
  pub, brand, persona, onClose, onSave, onRegenerate, onSent, onVerify,
}: {
  onVerify: () => Promise<{ listed: boolean; message: string; snippet?: string }>;
  onSent: (stage: Stage, how: "gmail" | "fallback") => void;
  pub: Publication;
  brand: Brand;
  persona: PersonaMode;
  onClose: () => void;
  onSave: (f: AssetFields) => Promise<void>;
  onRegenerate: (angle: number, note?: string) => Promise<{ engine: string; angle: string }>;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Contacts & Proof");
  const [version, setVersion] = useState(0);
  useEscape(onClose);

  const asset = pub.assets[persona];
  return (
    <div className="fixed inset-0 z-40">
      <div className="anim-fade absolute inset-0 bg-black/20" onClick={onClose} />
      <aside
        role="dialog"
        aria-label={`${pub.name} outreach`}
        className="anim-slide absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col border-l border-hairline bg-surface shadow-[-12px_0_40px_rgba(0,0,0,0.10)]"
      >
        <header className="border-b border-hairline px-5 pb-0 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold">{pub.name}</h2>
                <Badge>{pub.region}</Badge>
                <Badge tone={ROUTE_TONE[pub.routeType]}>{pub.routeType}</Badge>
              </div>
              <a href={pub.articleUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-start gap-1 text-[12px] text-brand hover:underline">
                <span className="line-clamp-2">{pub.articleTitle}</span>
                <ExternalLink className="mt-0.5 size-3 shrink-0" />
              </a>
              <div className="mt-2">
                <Badge tone="indigo">
                  <Pencil className="size-3" />
                  Drafting as {persona === "branly_agency" ? "Branly AI" : brand.name.split(" ")[0]}
                </Badge>
              </div>
            </div>
            <Button variant="ghost" size="sm" aria-label="Close (Esc)" onClick={onClose} className="w-7 px-0">
              <X className="size-4" />
            </Button>
          </div>
          {!pub.brandMentioned && <VerifyRow onVerify={onVerify} />}
          <nav role="tablist" className="-mb-px mt-3 flex gap-4 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand",
                  tab === t ? "border-brand text-ink" : "border-transparent text-ink2 hover:text-ink",
                )}
              >
                {t}
              </button>
            ))}
          </nav>
        </header>

        <div className="flex-1 overflow-y-auto bg-canvas/50 px-5 py-4">
          {tab === "Contacts & Proof" && <ContactsTab pub={pub} />}
          {tab === "AI Answer Impact" && <AnswerTab pub={pub} brand={brand} />}
          {tab === "Article Anatomy" && <AnatomyTab pub={pub} blurb={asset?.publicationBlurb ?? ""} />}
          {(tab === "Pitch & Blurb" || tab === "Follow-ups") &&
            (asset ? (
              <AssetPanes
                brand={brand}
                key={`${pub.id}:${persona}:${version}`}
                tab={tab}
                pub={pub}
                initial={fieldsOf(asset)}
                onSave={onSave}
                onSent={onSent}
                onRegenerate={async (angle, note) => {
                  const r = await onRegenerate(angle, note);
                  setVersion((v) => v + 1);
                  return r;
                }}
              />
            ) : (
              <p className="text-sm text-ink2">No drafts for this persona yet.</p>
            ))}
        </div>
      </aside>
    </div>
  );
}

function AssetPanes({
  tab, pub, brand, initial, onSave, onRegenerate, onSent,
}: {
  brand: Brand;
  onSent: (stage: Stage, how: "gmail" | "fallback") => void;
  tab: (typeof TABS)[number];
  pub: Publication;
  initial: AssetFields;
  onSave: (f: AssetFields) => Promise<void>;
  onRegenerate: (angle: number, note?: string) => Promise<{ engine: string; angle: string }>;
}) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const last = useRef(initial);

  const set = (k: keyof AssetFields, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const commit = async () => {
    if (JSON.stringify(draft) === JSON.stringify(last.current)) return;
    setState("saving");
    try {
      await onSave(draft);
      last.current = draft;
      setState("saved");
    } catch {
      setState("error");
    }
  };

  const status = (
    <p className={cn("mb-3 h-4 text-right text-[11px]", state === "error" ? "text-red-600" : "text-ink2")} aria-live="polite">
      {state === "saving" && "Saving…"}
      {state === "saved" && "Saved"}
      {state === "error" && "Could not save. Check connection and try again."}
    </p>
  );

  return (
    <>
      {status}
      {tab === "Pitch & Blurb" ? (
        <PitchTab pub={pub} brand={brand} draft={draft} set={set} commit={commit} onRegenerate={onRegenerate} onSent={onSent} />
      ) : (
        <FollowUpTab pub={pub} draft={draft} set={set} commit={commit} onSent={onSent} />
      )}
    </>
  );
}

function VerifyRow({ onVerify }: { onVerify: () => Promise<{ listed: boolean; message: string; snippet?: string }> }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ listed: boolean; message: string; snippet?: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      setRes(await onVerify());
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-2.5 space-y-1.5">
      <Button size="sm" onClick={run} disabled={busy}>{busy ? "Checking live page…" : "Check Live Page for Listing"}</Button>
      {res && (
        <p role="status" className={cn("rounded-lg px-2.5 py-1.5 text-[12px]", res.listed ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900")}>
          {res.message}{res.snippet && <span className="mt-0.5 block text-[11px] opacity-80">…{res.snippet}…</span>}
        </p>
      )}
      {err && <p role="alert" className="text-[12px] text-red-600">{err}</p>}
    </div>
  );
}
