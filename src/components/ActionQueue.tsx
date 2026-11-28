"use client";

import { ArrowRight, CheckCircle2, MailCheck, MessageSquareReply, Search, UserSearch } from "lucide-react";
import type { Publication } from "@/lib/types";
import { actionQueue, daysInStatus, type QueueItem } from "@/lib/queue";
import { impactScore } from "@/lib/utils";
import { Badge } from "./ui";

const ICON = { reply: MessageSquareReply, followup: MailCheck, pitch: ArrowRight, contact: UserSearch, verify: Search } as const;

/** Today's work, most urgent first. Follow-up timing follows the Day 0 / Day 4 / Day 9 sequence. */
export function ActionQueue({ pubs, onOpen }: { pubs: Publication[]; onOpen: (id: string) => void }) {
  const items: QueueItem[] = actionQueue(pubs);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Action Queue</h1>
        <p className="mt-0.5 text-[13px] text-ink2">{items.length ? `${items.length} things to do next, most urgent first.` : "Nothing is due. New work appears here as follow-ups come due."}</p>
      </div>
      {items.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-hairline bg-surface p-12 text-center">
          <CheckCircle2 className="size-8 text-emerald-500" />
          <p className="mt-2 text-sm font-medium">You are caught up.</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {items.map((it) => {
            const Icon = ICON[it.kind];
            const d = daysInStatus(it.pub);
            return (
              <li key={it.pub.id}>
                <button onClick={() => onOpen(it.pub.id)} className="flex w-full items-center gap-3 rounded-2xl border border-hairline bg-surface p-3.5 text-left transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint text-brand"><Icon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{it.title}</span>
                    <span className="block truncate text-[12px] text-ink2">{it.pub.name} · {it.pub.articleTitle}</span>
                    <span className="block text-[12px]">{it.detail}</span>
                  </span>
                  <span className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                    <Badge tone="indigo"><span className="num tabular-nums">Impact {impactScore(it.pub)}</span></Badge>
                    {d !== null && <span className="num text-[10px] tabular-nums text-ink2">{d}d in {it.pub.outreachStatus}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
