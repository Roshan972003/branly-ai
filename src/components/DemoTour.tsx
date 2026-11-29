"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, List, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { englishVoices, speak } from "@/lib/speech";

export interface DemoCta { label: string; run: () => void }
export interface DemoStep {
  title: string;
  text: string;
  /** Moves the app to the right screen. Runs before the highlight appears. Must not write data. */
  run: () => void | Promise<void>;
  /** CSS selector of the element to highlight. */
  target?: string;
  cta?: DemoCta[];
}
export interface DemoIntro { title: string; subtitle: string; stats: [string, string][] }

const SPEEDS = [1, 1.5, 2] as const;

/**
 * A guided, self-playing tour over the real app, with an intro, optional voice narration, speed control and a chapter menu.
 * It only navigates and highlights; it never sends or saves anything.
 */
export function DemoTour({ steps, intro, onExit }: { steps: DemoStep[]; intro: DemoIntro; onExit: () => void }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [narrate, setNarrate] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [chapters, setChapters] = useState(false);
  const [capTop, setCapTop] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;
  const token = useRef(0);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const go = useCallback((n: number) => setI(Math.min(Math.max(n, 0), steps.length - 1)), [steps.length]);

  // Run the step, then keep the highlight glued to its element.
  useEffect(() => {
    if (!started) return;
    const mine = ++token.current;
    let raf = 0;
    let off = false;
    const pending = setTimeout(async () => {
      await step.run();
      if (token.current !== mine) return;
      const find = () => (step.target ? document.querySelector<HTMLElement>(step.target) : null);
      // Keep the highlight inside the visible area and clear of the caption card; tall targets scroll to their top.
      const measure = (el: HTMLElement | null) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) return null;
        const top = r.top < 64 && r.bottom - 64 >= 24 ? 64 : r.top;
        const reserve = (document.querySelector('[aria-label="Demo"]')?.getBoundingClientRect().height ?? 190) + 40;
        const bottom = r.bottom > vh - reserve && vh - reserve - top >= 24 ? vh - reserve : r.bottom;
        return { top, left: r.left, width: r.width, height: Math.max(bottom - top, 8) };
      };
      setTimeout(() => {
        const el = find();
        // Put the target just under the header, in the clear area above the caption card. Fixed panels (drawer, chat) stay put.
        const align = () => { const t = find(); if (t && !t.closest("aside, [role=dialog]")) window.scrollBy({ top: t.getBoundingClientRect().top - 90, behavior: "smooth" }); };
        if (el) { align(); setTimeout(align, 900); } // again once late-loading content has settled
        setRect(measure(el));
      }, 500);
      // Follow the target on every frame so the highlight never lags behind the scrolling page.
      const follow = () => {
        if (off) return;
        const n = measure(find());
        setRect((o) => (o === n || (o && n && o.top === n.top && o.left === n.left && o.width === n.width && o.height === n.height) ? o : n));
        raf = requestAnimationFrame(follow);
      };
      raf = requestAnimationFrame(follow);
      // Decide once, after the page has settled, whether the caption sits at the top or the bottom.
      setTimeout(() => {
        if (off) return;
        const n = measure(find());
        const cap = document.querySelector('[aria-label="Demo"]')?.getBoundingClientRect().height ?? 190;
        setCapTop(!!n && n.top + n.height > window.innerHeight - (cap + 60) && n.top > 300);
      }, 1700);
    }, 0);
    return () => { off = true; clearTimeout(pending); cancelAnimationFrame(raf); };
  }, [step, started]);

  // Voices load late in most browsers.
  useEffect(() => {
    if (!canSpeak) return;
    const load = () => setVoices(englishVoices());
    const t = setTimeout(load, 0);
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => { clearTimeout(t); window.speechSynthesis.removeEventListener("voiceschanged", load); };
  }, [canSpeak]);

  // Narration: speak the caption sentence by sentence, and advance when it ends.
  useEffect(() => {
    if (!started || !narrate || !canSpeak) return;
    const voice = voices.find((v) => v.name === voiceName) ?? voices[0] ?? null;
    return speak(`${step.title}. ${step.text}`, { voice, rate: speed, onEnd: () => { if (playing && !last) setTimeout(() => go(i + 1), 600); } });
  }, [i, narrate, started, speed, playing, last, go, step, canSpeak, voices, voiceName]);

  // Timed advance when not narrating.
  useEffect(() => {
    if (!started || !playing || last || narrate) return;
    const t = setTimeout(() => go(i + 1), Math.max(7000, step.text.length * 62) / speed);
    return () => clearTimeout(t);
  }, [i, playing, last, go, started, narrate, speed, step]);

    const exit = useCallback(() => { if (canSpeak) window.speechSynthesis.cancel(); onExit(); }, [onExit, canSpeak]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
      else if (!started) { if (e.key === "Enter") setStarted(true); }
      else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " " && !/^(INPUT|TEXTAREA|BUTTON)$/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [i, go, exit, started]);

  if (!started) {
    return (
      <div role="dialog" aria-label="Demo introduction" className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
        <div className="anim-pop w-full max-w-xl rounded-3xl border border-hairline bg-surface p-8 text-center shadow-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">Guided demo</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{intro.title}</h1>
          <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-ink2">{intro.subtitle}</p>
          <dl className="mt-6 grid grid-cols-4 gap-2">
            {intro.stats.map(([v, t]) => <div key={t} className="rounded-xl bg-tint p-3"><dt className="num text-2xl font-semibold tabular-nums">{v}</dt><dd className="text-[10px] text-ink2">{t}</dd></div>)}
          </dl>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button onClick={() => setStarted(true)} className="h-10 rounded-xl bg-brand-solid px-5 text-[14px] font-semibold text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">▶ Start the demo</button>
            {canSpeak && <button onClick={() => { setNarrate(true); setStarted(true); }} className="h-10 rounded-xl border border-hairline px-4 text-[14px] font-medium hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">🔊 Start with voice</button>}
            <button onClick={exit} className="h-10 rounded-xl px-3 text-[13px] text-ink2 hover:text-ink">Skip</button>
          </div>
          <p className="mt-4 text-[11px] text-ink2">{steps.length} steps · about 3 minutes (1 minute at 2×) · it only navigates and highlights. Nothing is sent or saved.</p>
        </div>
      </div>
    );
  }

  const pad = 8;
  return (
    <>
      {rect && (
        <div aria-hidden className="pointer-events-none fixed z-[65] rounded-2xl border-2 border-brand" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(0,0,0,0.45), 0 0 24px 2px var(--c-brand)" }} />
      )}
      <div role="dialog" aria-label="Demo" className={`anim-pop fixed left-1/2 z-[70] w-[min(600px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border border-hairline bg-surface p-4 shadow-2xl ${capTop ? "top-20" : "bottom-6"}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="num text-[10px] font-semibold uppercase tracking-wider text-brand">Demo · step {i + 1} of {steps.length}</p>
            <h2 className="mt-0.5 text-[16px] font-semibold">{step.title}</h2>
          </div>
          <button onClick={exit} aria-label="Exit demo (Esc)" className="grid size-7 shrink-0 place-items-center rounded-md text-ink2 hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><X className="size-4" /></button>
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink2">{step.text}</p>
        {chapters && (
          <ul className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-hairline p-1 text-[12px]">
            {steps.map((s, n) => <li key={s.title}><button onClick={() => { go(n); setChapters(false); }} className={cn("flex w-full gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-tint", n === i && "bg-tint font-semibold")}><span className="num w-5 shrink-0 text-ink2">{n + 1}</span>{s.title}</button></li>)}
          </ul>
        )}
        <div className="mt-3 flex items-center gap-1.5">
          <div className="flex flex-1 gap-0.5" aria-hidden>
            {steps.map((_, n) => <span key={n} className={cn("h-1 flex-1 rounded-full", n < i ? "bg-brand-solid" : n === i ? "bg-brand" : "bg-tint")} />)}
          </div>
          <button onClick={() => setChapters((c) => !c)} aria-label="Chapters" aria-expanded={chapters} title="Jump to a step" className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><List className="size-4" /></button>
          <button onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])} aria-label={`Speed ${speed}x`} title="Change speed" className="num h-8 rounded-lg border border-hairline px-2 text-[12px] tabular-nums hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{speed}×</button>
          {canSpeak && narrate && voices.length > 1 && <select value={voiceName || voices[0].name} onChange={(e) => setVoiceName(e.target.value)} aria-label="Narrator voice" title="Narrator voice" className="h-8 max-w-28 rounded-lg border border-hairline bg-surface px-1.5 text-[11px] focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{voices.slice(0, 8).map((v) => <option key={v.name} value={v.name}>{v.name.replace(/^(Microsoft|Google)\s+/, "").replace(/\s*\(.*\)/, "")}</option>)}</select>}
          {canSpeak && <button onClick={() => setNarrate((n) => !n)} aria-label={narrate ? "Turn voice off" : "Turn voice on"} aria-pressed={narrate} title="Voice narration" className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{narrate ? <Volume2 className="size-4 text-brand" /> : <VolumeX className="size-4" />}</button>}
          <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous step" className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><ChevronLeft className="size-4" /></button>
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
          <button onClick={() => (last ? exit() : go(i + 1))} aria-label={last ? "Finish" : "Next step"} className="grid size-8 place-items-center rounded-lg border border-hairline hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><ChevronRight className="size-4" /></button>
        </div>
        {last && step.cta && (
          <div className="mt-3 flex flex-wrap gap-2">
            {step.cta.map((c, n) => <button key={c.label} onClick={c.run} className={cn("h-9 rounded-lg px-3 text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none", n === 0 ? "bg-brand-solid text-white" : "border border-hairline hover:bg-tint")}>{c.label}</button>)}
          </div>
        )}
      </div>
    </>
  );
}
