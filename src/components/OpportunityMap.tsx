"use client";

import { useState } from "react";
import type { Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";
import { ROUTE_LABEL } from "@/lib/plain";

/** How ready a contact is: a public email 50, a named person 30, a source-backed name 20. */
export const reach = (p: Publication) => {
  const named = p.contacts.filter((c) => !/^unresolved/i.test(c.fullName));
  return (p.contacts.some((c) => c.email) ? 50 : 0) + (named.length ? 30 : 0) + (named.some((c) => c.verificationStatus !== "Needs Manual LinkedIn") ? 20 : 0);
};

const W = 640, H = 340, L = 44, B = 36, T = 16, R = 16;
const x = (v: number) => L + (v / 100) * (W - L - R);
const y = (v: number) => H - B - (v / 100) * (H - B - T);

/** Every article placed by how much it matters (up) and how reachable its contact is (right). The top-right corner is where to start. */
export function OpportunityMap({ pubs, onOpen }: { pubs: Publication[]; onOpen: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const open = pubs.filter((p) => !p.brandMentioned);
  if (!open.length) return <p className="text-sm text-ink2">Every tracked article already lists the brand.</p>;
  const jit = (id: string) => ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 9) - 4;
  const quick = open.filter((p) => reach(p) >= 50 && impactScore(p) >= 60).length;
  const h = pubs.find((p) => p.id === hover);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Opportunity map: article impact against contact readiness" className="w-full">
        <rect x={x(50)} y={y(100)} width={x(100) - x(50)} height={y(50) - y(100)} className="fill-emerald-500/10" />
        <text x={x(100) - 6} y={y(100) + 14} textAnchor="end" className="fill-emerald-600 text-[10px] font-semibold">START HERE</text>
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-hairline" strokeDasharray={t ? "2 4" : undefined} />
            <text x={L - 8} y={y(t) + 3} textAnchor="end" className="fill-ink2 text-[10px]">{t}</text>
            <text x={x(t)} y={H - B + 16} textAnchor="middle" className="fill-ink2 text-[10px]">{t}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="fill-ink2 text-[11px]">Contact readiness: public email, named person, proof of source →</text>
        <text transform={`rotate(-90 12 ${(T + H - B) / 2})`} x={12} y={(T + H - B) / 2} textAnchor="middle" className="fill-ink2 text-[11px]">Priority score →</text>
        {open.map((p) => {
          const cx = x(Math.min(100, Math.max(0, reach(p) + jit(p.id)))), cy = y(impactScore(p));
          const hot = reach(p) >= 50 && impactScore(p) >= 60;
          return (
            <g key={p.id} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)} onClick={() => onOpen(p.id)} className="cursor-pointer">
              <circle cx={cx} cy={cy} r={7 + p.competitorsMentioned.length * 2} className={hot ? "fill-emerald-500/70 stroke-emerald-600" : "fill-sky-500/50 stroke-sky-600"} strokeWidth={1.5} />
              <title>{`${p.name}: priority ${impactScore(p)}, readiness ${reach(p)}`}</title>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-[12px] text-ink2" aria-live="polite">
        {h ? <><b className="text-ink">{h.name}</b> · priority {impactScore(h)} · readiness {reach(h)} · {ROUTE_LABEL[h.routeType]}. Click to open.</> : <><b className="text-ink">{quick}</b> article{quick === 1 ? "" : "s"} in the green corner: high priority and ready to contact. Bubble size shows how many rivals are already listed. Click any dot.</>}
      </p>
    </div>
  );
}
