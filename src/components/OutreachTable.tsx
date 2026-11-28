"use client";

import { useEffect } from "react";
import { ExternalLink, FileText, ShieldAlert, ShieldCheck } from "lucide-react";
import { STATUSES, type Contact, type OutreachStatus, type Publication } from "@/lib/types";
import { cn, impactScore } from "@/lib/utils";
import { freshness } from "@/lib/freshness";
import { engineBias, fanOut, timing } from "@/lib/tactics";
import { ROUTE_LABEL, priority, whyLine } from "@/lib/plain";
import type { Brand } from "@/lib/types";
import { Badge, CopyButton, LinkedInIcon, Monogram, ROUTE_TONE } from "./ui";

const STATUS_DOT: Record<OutreachStatus, string> = {
  "Ready to Pitch": "bg-ink2",
  "Day 0 Sent": "bg-sky-500",
  "Follow-up #1": "bg-indigo-500",
  "Follow-up #2": "bg-amber-500",
  Listed: "bg-emerald-500",
  "Commercial Review": "bg-orange-500",
  "Replied · Sample Requested": "bg-emerald-500",
  "Replied · Proof Needed": "bg-amber-400",
  "Replied · Redirected": "bg-orange-500",
  "Replied · Locked": "bg-red-500",
};

function ContactLine({ c }: { c: Contact }) {
  const ok = c.verificationStatus !== "Needs Manual LinkedIn";
  const unresolved = /^unresolved/i.test(c.fullName);
  return (
    <div className="flex items-center gap-1.5 text-[12px]">
      {ok ? (
        <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" aria-label={c.verificationStatus} />
      ) : (
        <ShieldAlert className="size-3.5 shrink-0 text-amber-600" aria-label={c.verificationStatus} />
      )}
      <span className={cn("min-w-0 max-w-[150px] truncate font-medium", unresolved && "text-ink2")} title={`${c.fullName}, ${c.jobTitle}`}>
        {c.fullName.replace(/^Unresolved:\s*/i, "")}
      </span>
      <span className="hidden shrink-0 whitespace-nowrap text-ink2 xl:inline">· {c.roleCategory === "Affiliate / Partnerships" ? "Partnerships" : c.roleCategory}</span>
      {c.linkedinUrl && (
        <a
          href={c.linkedinUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`${c.fullName} on LinkedIn`}
          className="rounded p-0.5 text-ink2 hover:bg-black/[0.06] hover:text-[#0A66C2]"
        >
          <LinkedInIcon className="size-3.5" />
        </a>
      )}
      {c.email ? (
        <CopyButton text={c.email} label="Email" className="h-6 px-2 text-[11px]" />
      ) : c.contactFormUrl ? (
        <a href={c.contactFormUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
          <Badge tone="neutral" className="hover:bg-black/10">
            <FileText className="size-3" />
            Editorial Form
          </Badge>
        </a>
      ) : (
        <span className="text-[11px] text-ink2">No public email</span>
      )}
    </div>
  );
}

export function OutreachTable({
  pubs, selectedId, onSelect, onStatus, navEnabled = true, detail = false, brand,
}: {
  detail?: boolean;
  brand?: Brand;
  navEnabled?: boolean;
  pubs: Publication[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStatus: (id: string, s: OutreachStatus) => void;
}) {
  useEffect(() => {
    if (!navEnabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const rows = [...document.querySelectorAll<HTMLElement>("tbody tr[data-row]")];
      if (!rows.length) return;
      e.preventDefault();
      const cur = rows.findIndex((r) => r === document.activeElement || r.contains(document.activeElement));
      const next = e.key === "ArrowDown" ? Math.min(cur + 1, rows.length - 1) : Math.max(cur < 0 ? 0 : cur - 1, 0);
      rows[next].focus();
      rows[next].scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navEnabled]);

  if (!pubs.length) {
    return <div className="rounded-xl border border-hairline bg-surface p-10 text-center text-sm text-ink2">No publications match these filters.</div>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-hairline bg-surface">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b border-hairline text-[11px] font-medium uppercase tracking-wide text-ink2">
            <th className="px-4 py-2.5">Article</th>
            <th className="px-3 py-2.5">Who to contact</th>
            <th className="px-3 py-2.5">How to get in</th>
            {detail && <th className="px-3 py-2.5">What they want</th>}
            <th className="px-4 py-2.5">Status</th>
          </tr>
        </thead>
        <tbody>
          {pubs.map((p) => {
            const author = p.contacts.find((c) => c.roleCategory === "Author");
            const second =
              p.routeType === "Affiliate Program" || p.routeType === "Sponsored Placement"
                ? p.contacts.find((c) => c.roleCategory === "Affiliate / Partnerships")
                : p.contacts.find((c) => c.roleCategory === "Section Editor");
            return (
              <tr
                key={p.id}
                data-row
                tabIndex={0}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onSelect(p.id);
                  }
                }}
                className={cn(
                  "cursor-pointer border-b border-hairline align-top transition-colors last:border-0 hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
                  selectedId === p.id && "bg-sky-50/60",
                )}
              >
                <td className="px-4 py-3.5">
                  <div className="flex gap-3">
                    <Monogram name={p.name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold">{p.name}</span>
                        <Badge>{p.region}</Badge>
                        {p.brandMentioned && <Badge tone="emerald">Listed</Badge>}
                        {!!p.replyThreads?.length && <Badge tone="emerald">Replied</Badge>}
                        <span className={cn("text-[10px] font-semibold", priority(p).tone)} title={`Priority score ${impactScore(p)} of 100: higher when the brand is missing, a verified contact exists, and the route is clear.`}>{priority(p).label} priority</span>
                      </div>
                      <div className="text-[11px] text-ink2">{p.domain}</div>
                      {detail && <div className={cn("mt-0.5 text-[10px] font-medium", freshness(p).kind === "stale" ? "text-amber-700" : "text-ink2")}>{freshness(p).label}</div>}
                      {detail && <div className="text-[10px] text-ink2">{timing(p).label} · {engineBias(p).label}</div>}
                      <a
                        href={p.articleUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 inline-flex max-w-[280px] items-start gap-1 text-[12px] text-brand hover:underline"
                      >
                        <span className="line-clamp-2">{p.articleTitle}</span>
                        <ExternalLink className="mt-0.5 size-3 shrink-0" />
                      </a>
                      {p.competitorsMentioned.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {p.competitorsMentioned.map((c) => (
                            <Badge key={c}>{c}</Badge>
                          ))}
                        </div>
                      )}
                      {brand && <p className="mt-1.5 max-w-[300px] text-[11px] leading-snug text-ink2">{whyLine(p, brand)}</p>}
                      {detail && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {fanOut(p).map((f) => (
                            <span key={f} className="rounded border border-hairline px-1.5 py-px text-[10px] text-ink2">{f}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <div className="space-y-1.5">
                    {author && <ContactLine c={author} />}
                    {second && <ContactLine c={second} />}
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <Badge tone={ROUTE_TONE[p.routeType]}>{ROUTE_LABEL[p.routeType]}</Badge>
                </td>
                {detail && (
                  <td className="px-3 py-3.5">
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {p.listingCriteria.slice(0, 3).map((c) => (
                        <Badge key={c}>{c}</Badge>
                      ))}
                    </div>
                  </td>
                )}
                <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                  <div className="relative inline-flex items-center">
                    <span className={cn("pointer-events-none absolute left-2.5 size-1.5 rounded-full", STATUS_DOT[p.outreachStatus])} />
                    <select
                      aria-label={`Status for ${p.name}`}
                      value={p.outreachStatus}
                      onChange={(e) => onStatus(p.id, e.target.value as OutreachStatus)}
                      className="h-7 cursor-pointer appearance-none rounded-full border border-hairline bg-surface pl-6 pr-3 text-xs font-medium hover:bg-black/[0.03] focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      {STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
