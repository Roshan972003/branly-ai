"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Action { id: string; label: string; group: string; run: () => void }

export function CommandPalette({ actions, onClose }: { actions: Action[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/\s+/g, "");
    if (!t) return actions;
    /** Lower is better: substring beats an in-order subsequence; no match returns -1. */
    const score = (h: string) => {
      const at = h.indexOf(t);
      if (at >= 0) return at;
      let i = 0, gaps = 0;
      for (const ch of h) { if (ch === t[i]) i++; else if (i) gaps++; }
      return i === t.length ? 100 + gaps : -1;
    };
    return actions.map((a) => ({ a, s: score(`${a.group}${a.label}`.toLowerCase().replace(/\s+/g, "")) })).filter((x) => x.s >= 0).sort((x, y) => x.s - y.s).map((x) => x.a);
  }, [q, actions]);
  const at = Math.min(i, Math.max(shown.length - 1, 0));
  const run = (a?: Action) => { if (!a) return; onClose(); a.run(); };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]" onKeyDown={(e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") { e.preventDefault(); setI((at + 1) % Math.max(shown.length, 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setI((at - 1 + shown.length) % Math.max(shown.length, 1)); }
      else if (e.key === "Enter") { e.preventDefault(); run(shown[at]); }
    }}>
      <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-label="Command palette" className="relative w-full max-w-lg overflow-hidden rounded-xl border border-hairline bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-hairline px-3">
          <Search className="size-4 text-ink2" />
          <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Type a command…" aria-label="Command" className="h-11 flex-1 bg-transparent text-sm outline-none" />
          <kbd className="rounded border border-hairline px-1.5 py-0.5 text-[10px] text-ink2">Esc</kbd>
        </div>
        <ul role="listbox" className="max-h-[50vh] overflow-y-auto py-1.5">
          {shown.length === 0 && <li className="px-3 py-6 text-center text-xs text-ink2">No matching command.</li>}
          {shown.map((a, n) => (
            <li key={a.id} role="option" aria-selected={n === at} onMouseEnter={() => setI(n)} onClick={() => run(a)}
              className={cn("flex cursor-pointer items-center gap-2 px-3 py-2 text-[13px]", n === at && "bg-black/[0.05]")}>
              <span className="w-24 shrink-0 text-[11px] text-ink2">{a.group}</span>
              <span className="truncate">{a.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
