"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DemoStep {
  title: string;
  text: string;
  /** Moves the app to the right screen. Runs before the highlight appears. Must not write data. */
  run: () => void | Promise<void>;
  /** CSS selector of the element to highlight. */
  target?: string;
  /** Optional button on the final card. */
  cta?: { label: string; run: () => void };
}

const STEP_MS = 9000;

/** A guided, self-playing tour over the real app. It only navigates and highlights; it never sends or saves anything. */
export function DemoTour({ steps, onExit }: { steps: DemoStep[]; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;
  const token = useRef(0);

  const go = useCallback((n: number) => setI(Math.min(Math.max(n, 0), steps.length - 1)), [steps.length]);

  // Run the step, then keep the highlight glued to its element.
  useEffect(() => {
    const mine = ++token.current;
    let timer: ReturnType<typeof setInterval> | undefined;
    const pending = setTimeout(async () => {
      await step.run();
      if (token.current !== mine) return;
      const find = () => (step.target ? document.querySelector<HTMLElement>(step.target) : null);
      const update = () => {
        const el = find();
        if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); setRect(el.getBoundingClientRect()); } else setRect(null);
      };
      setTimeout(update, 450);
      timer = setInterval(() => { const el = find(); setRect(el ? el.getBoundingClientRect() : null); }, 300);
    }, 0);
    return () => { clearTimeout(pending); if (timer) clearInterval(timer); };
  }, [step]);

  // Auto-advance while playing.
  useEffect(() => {
    if (!playing || last) return;
    const t = setTimeout(() => go(i + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [i, playing, last, go]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " " && !/^(INPUT|TEXTAREA|BUTTON)$/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [i, go, onExit]);

  const pad = 8;
  return (
    <>
      {rect && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[65] rounded-2xl border-2 border-brand transition-all duration-300"
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(0,0,0,0.45), 0 0 24px 2px var(--c-brand)" }}
        />
      )}
      <div role="dialog" aria-label="Demo" className="anim-pop fixed bottom-6 left-1/2 z-[70] w-[min(560px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border border-hairline bg-surface p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="num text-[10px] font-semibold uppercase tracking-wider text-brand">Demo · step {i + 1} of {steps.length}</p>
            <h2 className="mt-0.5 text-[16px] font-semibold">{step.title}</h2>
          </div>
          <button onClick={onExit} aria-label="Exit demo (Esc)" className="grid size-7 shrink-0 place-items-center rounded-md text-ink2 hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><X className="size-4" /></button>
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink2">{step.text}</p>
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {steps.map((_, n) => <span key={n} className={cn("h-1 flex-1 rounded-full", n < i ? "bg-brand-solid" : n === i ? "bg-brand" : "bg-tint")} />)}
          </div>
          <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous step" className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><ChevronLeft className="size-4" /></button>
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
          {last && step.cta ? (
            <button onClick={step.cta.run} className="h-8 rounded-lg bg-brand-solid px-3 text-[13px] font-semibold text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{step.cta.label}</button>
          ) : (
            <button onClick={() => (last ? onExit() : go(i + 1))} aria-label={last ? "Finish" : "Next step"} className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><ChevronRight className="size-4" /></button>
          )}
        </div>
      </div>
    </>
  );
}
