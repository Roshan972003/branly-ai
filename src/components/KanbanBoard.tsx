"use client";

import { ArrowRight, MessageSquareReply } from "lucide-react";
import type { OutreachStatus, Publication } from "@/lib/types";
import { KANBAN, cn, impactScore, kanbanColumn, nextStage } from "@/lib/utils";
import { pickRecipient } from "@/lib/copy";
import { Badge, Monogram, ROUTE_TONE } from "./ui";
import { ROUTE_LABEL, priority } from "@/lib/plain";

export function KanbanBoard({ pubs, selectedId, onSelect, onStatus }: { pubs: Publication[]; selectedId: string | null; onSelect: (id: string) => void; onStatus: (id: string, s: OutreachStatus) => void }) {
  return (
    <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5" role="list" aria-label="Pipeline board">
      {KANBAN.map((col) => {
        const cards = pubs.filter((p) => kanbanColumn(p.outreachStatus) === col);
        return (
          <section key={col} role="listitem" aria-label={`${col}, ${cards.length} publications`} className="min-w-[220px] rounded-2xl border border-hairline bg-surface/60 p-2.5">
            <h3 className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-ink2">
              {col}<span className="num tabular-nums">{cards.length}</span>
            </h3>
            <ul className="space-y-2">
              {cards.map((p) => {
                const c = pickRecipient(p);
                const next = nextStage(p.outreachStatus);
                return (
                  <li key={p.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelect(p.id)}
                      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onSelect(p.id); } }}
                      className={cn("cursor-pointer rounded-xl border border-hairline bg-surface p-2.5 transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none", selectedId === p.id && "ring-1 ring-brand")}
                    >
                      <div className="flex items-center gap-2">
                        <Monogram name={p.name} className="size-7 text-[10px]" />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{p.name}</span>
                        <span className="text-[10px] font-semibold text-brand" title={`Priority score ${impactScore(p)} of 100`}>{priority(p).label}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <Badge tone={ROUTE_TONE[p.routeType]}>{ROUTE_LABEL[p.routeType]}</Badge>
                        <Badge>{p.region}</Badge>
                        {!!p.replyThreads?.length && <Badge tone="emerald"><MessageSquareReply className="size-3" />Reply Analyzed</Badge>}
                      </div>
                      <p className="mt-1.5 truncate text-[11px] text-ink2">{c && !/^unresolved/i.test(c.fullName) ? `${c.fullName} · ${c.roleCategory}` : "Contact unresolved"}</p>
                      {next && (
                        <button
                          onClick={(e) => { e.stopPropagation(); onStatus(p.id, next); }}
                          aria-label={`Move ${p.name} to ${next}`}
                          className="mt-2 inline-flex h-6 items-center gap-1 rounded-md border border-hairline px-2 text-[11px] font-medium text-ink2 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
                        >
                          {next}<ArrowRight className="size-3" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
              {!cards.length && <li className="px-1 py-3 text-center text-[11px] text-ink2">Empty</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
