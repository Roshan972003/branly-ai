"use client";

import { Activity, Bot, Target, BarChart3, Code2, Compass, FileText, Gauge, Mail, MessageSquareReply, Plug, PenLine, Radar, ShieldCheck, Sparkles, Swords, Wallet, Zap } from "lucide-react";
import type { View } from "./Rail";

export interface CapActions { integrations: () => void; view: (v: View) => void; discover: () => void; api: () => void; demo: () => void; playbook: () => void; agency: boolean }

/** Everything the tool does, one line each, with a button that jumps to it. */
export function Capabilities({ a }: { a: CapActions }) {
  const cards: { icon: typeof Zap; title: string; text: string; cta: string; run: () => void }[] = [
    { icon: Bot, title: "Personal assistants", text: "One for Branly across every brand, one for each brand. They answer only from your data, show the article behind each answer, and refuse anything else.", cta: "Ask the assistant", run: () => window.dispatchEvent(new CustomEvent("branly-chat", { detail: { scope: a.agency ? "branly" : "brand" } })) },
    { icon: Target, title: "Shows where to start", text: "Every article plotted by priority against how reachable its contact is. The green corner is your first move.", cta: "Open the map", run: () => a.view("insights") },
    { icon: Compass, title: "Finds the articles AI cites", text: "Searches 'best of' lists for your category, skips junk pages, and checks each link is live.", cta: "Find articles", run: a.discover },
    { icon: Zap, title: "Asks AI right now", text: "Puts the shopper's question to Gemini with Google Search. Shows who it names and what it cites.", cta: "Open AI insights", run: () => a.view("insights") },
    { icon: Radar, title: "Maps who AI trusts", text: "A live diagram from AI engines to articles to your brand. Gaps show as dashed lines.", cta: "See the map", run: () => a.view("insights") },
    { icon: Gauge, title: "Ranks every article", text: "A priority score from missing brand, verified contact, clear route and rivals cited.", cta: "Open Articles", run: () => a.view("matrix") },
    { icon: ShieldCheck, title: "Finds contacts with proof", text: "Page bylines, Hunter and public mastheads. Every name shows its source. Nothing is guessed.", cta: a.agency ? "See the proof" : "See editors", run: () => a.view(a.agency ? "audit" : "directory") },
    { icon: PenLine, title: "Writes the pitch", text: "Four pitch styles, two voices (agency or the brand itself), a blurb that matches the article's format.", cta: "Write pitches", run: () => a.view("studio") },
    { icon: Mail, title: "Sends in one click", text: "Opens Gmail with the message ready and moves the article to the next stage. Follow-ups are pre-written.", cta: "Open To-do", run: () => a.view("queue") },
    { icon: MessageSquareReply, title: "Reads editor replies", text: "Paste a reply. It reads the intent, rewrites your follow-ups and drafts your answer.", cta: "Open Articles", run: () => a.view("matrix") },
    { icon: Swords, title: a.agency ? "Shows rival slots" : "Keeps a press kit", text: a.agency ? "Who holds 'Best Overall' or 'Best Budget' in each article, and which one to take." : "Verified prices and proof points, one click to copy into any email.", cta: a.agency ? "Open Rivals" : "Open press kit", run: () => a.view(a.agency ? "warroom" : "vault") },
    { icon: BarChart3, title: "Estimates what listing is worth", text: "A slider turns 'articles won' into extra AI mentions and shopper clicks, with the assumptions shown.", cta: "Open AI insights", run: () => a.view("insights") },
    { icon: Code2, title: "Plugs into Branly", text: "A webhook takes Branly's tracker output, creates the articles and analyses them in the background.", cta: a.agency ? "See the API" : "Watch the demo", run: a.agency ? a.api : a.demo },
    { icon: FileText, title: "Hands over a playbook", text: "A printable plan with three waves, contacts, pitches and blurbs. Opens in your browser, saves as PDF.", cta: "Open playbook", run: a.playbook },
    { icon: Plug, title: "Connects to your tools", text: "Slack or Teams alerts, a follow-up calendar feed, an OpenAPI spec, a Branly callback and a second AI engine.", cta: "Open integrations", run: a.integrations },
    { icon: Wallet, title: "Shows the cost", text: "What it is built on, what each run costs, and a calculator you can edit.", cta: "Project & cost", run: () => a.view("about") },
    { icon: Sparkles, title: "Plays a guided demo", text: "A narrated 90-second tour of the real app. It never sends or saves anything.", cta: "Watch the demo", run: a.demo },
  ];
  return (
    <section aria-label="Everything this tool does">
      <h2 className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink2"><Activity className="size-3.5" />Everything this tool does</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.title} className="flex flex-col rounded-2xl border border-hairline bg-surface p-4">
            <span className="grid size-8 place-items-center rounded-lg bg-tint text-brand"><c.icon className="size-4" /></span>
            <h3 className="mt-2.5 text-[14px] font-semibold">{c.title}</h3>
            <p className="mt-1 flex-1 text-[12px] leading-relaxed text-ink2">{c.text}</p>
            <button onClick={c.run} className="mt-3 self-start text-[12px] font-semibold text-brand hover:underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{c.cta} →</button>
          </div>
        ))}
      </div>
    </section>
  );
}
