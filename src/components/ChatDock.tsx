"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, Copy, MessageCircle, RotateCcw, SendHorizontal, ShieldCheck, X } from "lucide-react";
import type { Brand, PersonaMode, Publication } from "@/lib/types";
import { suggestions, type ChatMsg, type Scope } from "@/lib/assistant";
import { notify } from "@/lib/notify";

/** Small markdown: **bold**, *italic*, `code`, emails, headings, nested bullets, and [[id]] chips that open the article. */
function Rich({ text, pubs, onOpen }: { text: string; pubs: Publication[]; onOpen: (id: string) => void }) {
  const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|\[\[[^\]]+\]\]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g).map((part, i) => {
      if (!part) return null;
      if (part.startsWith("**")) return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
      if (part.startsWith("`")) return <code key={i} className="rounded bg-black/20 px-1 py-0.5 font-mono text-[12px]">{part.slice(1, -1)}</code>;
      if (/^\*[^*]/.test(part) && part.endsWith("*")) return <em key={i} className="text-ink2">{part.slice(1, -1)}</em>;
      if (part.startsWith("[[")) {
        const id = part.slice(2, -2);
        const p = pubs.find((x) => x.id === id);
        return p ? <button key={i} onClick={() => onOpen(id)} title={`Open ${p.name}`} className="mx-0.5 inline-flex items-center gap-0.5 rounded-md border border-brand/30 bg-brand/10 px-1.5 py-px align-baseline text-[11px] font-medium text-brand hover:bg-brand/20 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">↗ {p.name}</button> : null;
      }
      if (/^[\w.+-]+@/.test(part)) return <span key={i} className="break-all font-mono text-[12px] text-ink">{part}</span>;
      return <Fragment key={i}>{part}</Fragment>;
    });
  return (
    <div className="space-y-2 text-[13px] leading-[1.55]">
      {text.split("\n").map((l, i) => {
        if (!l.trim() || /^\s*([*_-]\s*){3,}$/.test(l)) return null;
        const h = l.trim().match(/^#{1,4}\s+(.*)/);
        if (h) return <p key={i} className="pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink2">{inline(h[1].replace(/\*\*/g, ""))}</p>;
        const b = l.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(.*)/);
        if (b) return <p key={i} className={`flex gap-2 ${b[1].length >= 2 ? "pl-5" : "pl-1"}`}><span className="mt-[1px] text-brand">•</span><span className="min-w-0 flex-1">{inline(b[2])}</span></p>;
        return <p key={i}>{inline(l.trim())}</p>;
      })}
    </div>
  );
}

const NONE: ChatMsg[] = [];

export function ChatDock({ persona, brand, pubs, onOpen, demo = false }: { demo?: boolean; persona: PersonaMode; brand: Brand; pubs: Publication[]; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<{ p: PersonaMode; s: Scope } | null>(null);
  const scope: Scope = pick && pick.p === persona ? pick.s : persona === "brand_direct" ? "brand" : "branly";
  const setScope = useCallback((s: Scope) => setPick({ p: persona, s }), [persona]);
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const key = scope === "brand" ? `brand:${brand.id}` : "branly";
  const msgs = chats[key] ?? NONE;

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [msgs, open]);

  const send = useCallback(async (raw: string, forScope: Scope = scope) => {
    const text = raw.trim();
    if (!text || busy) return;
    const k = forScope === "brand" ? `brand:${brand.id}` : "branly";
    const history: ChatMsg[] = [...(chats[k] ?? []), { role: "user", text }];
    setChats((c) => ({ ...c, [k]: [...history, { role: "assistant", text: "" }] }));
    setInput("");
    setBusy(true);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope: forScope, brandId: brand.id, messages: history }), signal: ctl.signal });
      if (!res.body) throw new Error("no stream");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setChats((c) => ({ ...c, [k]: [...history, { role: "assistant", text: acc }] }));
      }
      if (!acc.trim()) setChats((c) => ({ ...c, [k]: [...history, { role: "assistant", text: "I did not get an answer. Please try again." }] }));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setChats((c) => ({ ...c, [k]: [...history, { role: "assistant", text: "I could not reach the assistant. Check your connection and try again." }] }));
    } finally {
      setBusy(false);
    }
  }, [brand.id, busy, chats, scope]);

  // Lets the demo and other screens open the assistant: window.dispatchEvent(new CustomEvent("branly-chat", { detail: { scope, prompt } }))
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ scope?: Scope; prompt?: string; close?: boolean }>).detail ?? {};
      if (d.close) { setOpen(false); return; }
      setOpen(true);
      if (d.scope) setScope(d.scope);
      if (d.prompt) void send(d.prompt, d.scope ?? scope);
    };
    window.addEventListener("branly-chat", on);
    return () => window.removeEventListener("branly-chat", on);
  }, [send, scope, setScope]);

  const title = scope === "brand" ? `${brand.name} Assistant` : "Branly Assistant";
  const tab = (s: Scope, label: string) => (
    <button key={s} onClick={() => setScope(s)} aria-pressed={scope === s} className={`flex-1 truncate rounded-md px-2 py-1 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none ${scope === s ? "bg-raised text-ink shadow-[0_1px_2px_rgba(0,0,0,0.25)]" : "text-ink2 hover:text-ink"}`}>{label}</button>
  );

  return (
    <>
      {!open && !demo && (
        <button onClick={() => setOpen(true)} aria-label="Ask the assistant" data-chat-fab className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-3 text-[13px] font-semibold text-white shadow-2xl transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none">
          <MessageCircle className="size-4" /> Ask the assistant
        </button>
      )}
      {open && (
        <section role="dialog" aria-label={title} data-chat className={`no-print fixed right-0 z-50 flex w-full flex-col overflow-hidden border border-hairline bg-surface shadow-2xl sm:right-5 sm:w-[440px] sm:rounded-2xl ${demo ? "top-16 h-[min(420px,60dvh)]" : "bottom-0 h-[min(640px,100dvh)] sm:bottom-5"}`}>
          <header className="border-b border-hairline px-4 pb-3 pt-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-[14px] font-semibold text-ink"><Bot className="size-4 text-brand" />{title}</p>
              <div className="flex items-center gap-1">
                {msgs.length > 0 && <button onClick={() => { abort.current?.abort(); setChats((c) => ({ ...c, [key]: [] })); setBusy(false); }} aria-label="Start over" title="Start over" className="rounded-md p-1.5 text-ink2 hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><RotateCcw className="size-3.5" /></button>}
                <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-md p-1.5 text-ink2 hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"><X className="size-4" /></button>
              </div>
            </div>
            <div role="group" aria-label="Which assistant" className="mt-2.5 flex gap-1 rounded-lg border border-hairline bg-surface p-0.5">
              {tab("branly", "Branly · all brands")}
              {tab("brand", `${brand.name} only`)}
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-[13px] leading-relaxed text-ink">
            {msgs.length === 0 && (
              <div>
                <p className="text-ink2">{scope === "brand" ? `Ask anything about ${brand.name}: its articles, contacts, pitches and next steps.` : "Ask about any brand, what to do first, or how the tool works."} Answers come only from this workspace.</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {suggestions(scope, brand.name).map((q) => (
                    <button key={q} onClick={() => void send(q)} className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-left text-[12px] text-ink hover:bg-tint focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{q}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                <div className={m.role === "user" ? "max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3 py-2 text-white" : "group min-w-0 max-w-[96%] rounded-2xl rounded-bl-md border border-hairline bg-tint px-3.5 py-2.5"}>
                  {m.role === "user" ? m.text : m.text ? <Rich text={m.text} pubs={pubs} onOpen={(id) => { onOpen(id); if (window.innerWidth < 640) setOpen(false); }} /> : <span className="inline-flex gap-1 py-1" aria-label="Thinking"><i className="size-1.5 animate-bounce rounded-full bg-ink2" /><i className="size-1.5 animate-bounce rounded-full bg-ink2 [animation-delay:120ms]" /><i className="size-1.5 animate-bounce rounded-full bg-ink2 [animation-delay:240ms]" /></span>}
                  {m.role === "assistant" && m.text && !(busy && i === msgs.length - 1) && (
                    <button onClick={() => { void navigator.clipboard?.writeText(m.text.replace(/\[\[[^\]]+\]\]/g, "")).then(() => notify("Copied.")); }} className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-ink2 hover:text-ink focus-visible:outline-none"><Copy className="size-3" />Copy</button>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="border-t border-hairline p-3">
            <div className="flex items-end gap-2">
              <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} rows={1} maxLength={800} aria-label="Message" placeholder={scope === "brand" ? `Ask about ${brand.name}…` : "Ask about any brand…"} className="max-h-28 min-h-9 flex-1 resize-none rounded-xl border border-hairline bg-surface px-3 py-2 text-[13px] text-ink outline-none placeholder:text-ink2 focus-visible:ring-2 focus-visible:ring-brand" />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="grid size-9 place-items-center rounded-xl bg-brand text-white disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none"><SendHorizontal className="size-4" /></button>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-ink2"><ShieldCheck className="size-3" />Answers only from this workspace. It never invents emails and cannot send or change anything.</p>
          </form>
        </section>
      )}
    </>
  );
}
