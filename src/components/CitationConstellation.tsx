"use client";

import { useState } from "react";
import type { Brand, Publication } from "@/lib/types";
import { ENGINES, engineBias } from "@/lib/tactics";

const EMERALD = "#10B981";
const AMBER = "#F59E0B";
const W = 960;
const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1} C${x1 + (x2 - x1) * 0.5} ${y1}, ${x1 + (x2 - x1) * 0.5} ${y2}, ${x2} ${y2}`;

/** Engines → cited publications → active brand. Emerald where the brand is listed, dashed amber where it is not. */
export function CitationConstellation({ brand, pubs, onOpen }: { brand: Brand; pubs: Publication[]; onOpen: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const rowH = 44;
  const H = Math.max(ENGINES.length * 52 + 40, pubs.length * rowH + 40);
  const ey = (i: number) => 30 + (i * (H - 60)) / Math.max(ENGINES.length - 1, 1);
  const py = (i: number) => 30 + (i * (H - 60)) / Math.max(pubs.length - 1, 1);
  const by = H / 2;
  const hp = pubs.find((p) => p.id === hover);
  const hoverEngines = hp ? engineBias(hp).high : [];
  const dim = (on: boolean) => (hover && !on ? 0.12 : 1);

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-hairline bg-surface">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Citation constellation: ${pubs.filter((p) => p.brandMentioned).length} of ${pubs.length} cited publications list ${brand.name}`} className="min-w-[760px]" style={{ width: "100%", height: "auto" }}>
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {/* engine -> publication */}
          {pubs.map((p, pi) =>
            engineBias(p).high.map((e) => {
              const ei = ENGINES.indexOf(e as (typeof ENGINES)[number]);
              if (ei < 0) return null;
              return <path key={`${p.id}-${e}`} d={curve(170, ey(ei), 372, py(pi))} fill="none" stroke="#06B6D4" strokeWidth={hover === p.id ? 2 : 1} opacity={hover ? (hover === p.id ? 0.9 : 0.05) : 0.28} />;
            }),
          )}
          {/* publication -> brand */}
          {pubs.map((p, pi) => (
            <path key={`b-${p.id}`} d={curve(588, py(pi), 790, by)} fill="none" stroke={p.brandMentioned ? EMERALD : AMBER} strokeWidth={p.brandMentioned ? 2.4 : 1.6} strokeDasharray={p.brandMentioned ? undefined : "6 5"} filter={p.brandMentioned ? "url(#glow)" : undefined} opacity={dim(hover === p.id)} />
          ))}
          {/* engines */}
          {ENGINES.map((e, i) => (
            <g key={e} opacity={hover ? (hoverEngines.includes(e) ? 1 : 0.35) : 1}>
              <rect x={10} y={ey(i) - 16} width={160} height={32} rx={10} style={{ fill: "var(--c-raised)", stroke: hoverEngines.includes(e) ? "#06B6D4" : "var(--c-hairline)" }} />
              <text x={90} y={ey(i) + 4} textAnchor="middle" fontSize={12} fontWeight={600} style={{ fill: "var(--c-ink)" }}>{e}</text>
            </g>
          ))}
          {/* publications */}
          {pubs.map((p, i) => (
            <g key={p.id} role="button" tabIndex={0} aria-label={`${p.name}: ${p.brandMentioned ? "lists" : "does not list"} ${brand.name}. Open drawer`} style={{ cursor: "pointer", outline: "none" }} opacity={dim(hover === p.id)}
              onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.id)} onBlur={() => setHover(null)} onClick={() => onOpen(p.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(p.id); } }}>
              <rect x={372} y={py(i) - 17} width={216} height={34} rx={10} style={{ fill: "var(--c-raised)", stroke: hover === p.id ? (p.brandMentioned ? EMERALD : AMBER) : "var(--c-hairline)" }} strokeWidth={hover === p.id ? 1.6 : 1} />
              <text x={386} y={py(i) + 4} fontSize={12} fontWeight={600} style={{ fill: "var(--c-ink)" }}>{p.name.length > 22 ? `${p.name.slice(0, 21)}…` : p.name}</text>
              <rect x={540} y={py(i) - 8} width={p.region === "IN" ? 34 : 50} height={16} rx={8} style={{ fill: "var(--c-tint)" }} />
              <text x={p.region === "IN" ? 557 : 565} y={py(i) + 4} textAnchor="middle" fontSize={9} fontWeight={600} style={{ fill: "var(--c-ink2)" }}>{p.region === "IN" ? "IN" : "GLOBAL"}</text>
            </g>
          ))}
          {/* brand */}
          <g>
            <rect x={790} y={by - 34} width={160} height={68} rx={16} style={{ fill: "var(--c-raised)", stroke: EMERALD }} strokeWidth={1.5} filter="url(#glow)" />
            <text x={870} y={by - 4} textAnchor="middle" fontSize={15} fontWeight={700} style={{ fill: "var(--c-ink)" }}>{brand.name.length > 15 ? `${brand.name.slice(0, 14)}…` : brand.name}</text>
            <text x={870} y={by + 16} textAnchor="middle" fontSize={10} style={{ fill: "var(--c-ink2)" }}>{pubs.filter((p) => p.brandMentioned).length} of {pubs.length} bridges live</text>
          </g>
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-ink2" aria-live="polite">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 rounded" style={{ background: EMERALD }} />Active citation bridge</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed" style={{ borderColor: AMBER }} />Broken citation gap</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 rounded" style={{ background: "#06B6D4" }} />Engine weighting (inferred)</span>
        <span className="ml-auto">{hp ? <>{hp.name} leans on <b className="text-ink">{engineBias(hp).high.join(" + ")}</b>. {hp.brandMentioned ? "Listed." : "Click to open the gap."}</> : "Hover a publication. Click to open its drawer."}</span>
      </div>
    </div>
  );
}
