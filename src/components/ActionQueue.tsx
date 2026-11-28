"use client";

import { ArrowRight, CheckCircle2, MailCheck, MessageSquareReply, Search, UserSearch } from "lucide-react";
import type { PersonaMode, Publication } from "@/lib/types";
import { actionQueue, daysInStatus, type QueueItem } from "@/lib/queue";
import { priority } from "@/lib/plain";
import { Button } from "./ui";
import { QuickSend } from "./QuickSend";
import type { Stage } from "./drawer/GmailButton";

const ICON = { reply: MessageSquareReply, followup: MailCheck, pitch: ArrowRight, contact: UserSearch, verify: Search } as const;

export function QueueCard({ it, persona, onOpen, onSent, big }: { it: QueueItem; persona: PersonaMode; onOpen: (id: string) => void; onSent: (id: string, stage: Stage, how: "gmail" | "fallback") => void; big?: boolean }) {
  const Icon = ICON[it.kind];
  const d = daysInStatus(it.pub);
  const pr = priority(it.pub);
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl border border-hairline bg-surface ${big ? "p-5" : "p-3.5"}`}>
      <span className={`grid shrink-0 place-items-center rounded-xl bg-tint text-brand ${big ? "size-11" : "size-9"}`}><Icon className={big ? "size-5" : "size-4"} /></span>
      <div className="min-w-0 flex-1">
        <p className={big ? "text-[16px] font-semibold" : "text-[13px] font-semibold"}>{it.title}</p>
        <p className="truncate text-[12px] text-ink2">{it.pub.name} · {it.pub.articleTitle}</p>
        <p className="text-[12px]">{it.detail}{d !== null && it.kind !== "pitch" ? ` (${d} days)` : ""}</p>
      </div>
      <span className={`hidden text-[11px] font-semibold sm:inline ${pr.tone}`} title={`Priority score ${pr.score} of 100`}>{pr.label} priority</span>
      <div className="flex gap-2">
        <QuickSend pub={it.pub} persona={persona} kind={it.kind} onSent={onSent} />
        <Button size="sm" onClick={() => onOpen(it.pub.id)}>{it.kind === "pitch" || it.kind === "followup" ? "Edit first" : "Open"}</Button>
      </div>
    </div>
  );
}

/** Today's work, most urgent first. */
export function ActionQueue({ pubs, persona, onOpen, onSent }: { pubs: Publication[]; persona: PersonaMode; onOpen: (id: string) => void; onSent: (id: string, stage: Stage, how: "gmail" | "fallback") => void }) {
  const items = actionQueue(pubs);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">To-do</h1>
        <p className="mt-0.5 text-[13px] text-ink2">{items.length ? `${items.length} things to do next, most urgent first. "Send" opens Gmail with the message ready.` : "Nothing is due. New work appears here as follow-ups come due."}</p>
      </div>
      {items.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-hairline bg-surface p-12 text-center">
          <CheckCircle2 className="size-8 text-emerald-500" />
          <p className="mt-2 text-sm font-medium">You are caught up.</p>
        </div>
      ) : (
        <ol className="space-y-2">{items.map((it) => <li key={it.pub.id}><QueueCard it={it} persona={persona} onOpen={onOpen} onSent={onSent} /></li>)}</ol>
      )}
    </div>
  );
}
