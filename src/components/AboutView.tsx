"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import pkg from "../../package.json";
import { ACTIONS, BUILD } from "@/lib/build-info";
import { Button } from "./ui";

const PURPOSE: Record<string, string> = {
  next: "Web framework and API routes (App Router, server rendering)",
  react: "User interface",
  "react-dom": "User interface",
  typescript: "Type-safe code across the whole app",
  "@google/genai": "Gemini models with Google Search grounding: research, copy, reply analysis",
  "@neondatabase/serverless": "Serverless Postgres driver for Neon",
  "drizzle-orm": "Typed database queries and schema",
  "drizzle-kit": "Database schema push",
  zod: "Validates every API input and model output",
  tailwindcss: "Styling and the dark / light themes",
  "lucide-react": "Icons",
  clsx: "Class name helper",
  "tailwind-merge": "Class name helper",
  eslint: "Code quality checks",
};

const SERVICES = [
  ["Vercel", "Hosting, serverless functions, global CDN", "Hobby is free; Pro is about $20 per seat per month"],
  ["Neon Postgres", "Stores brands, articles, contacts, drafts, replies", "Free tier exists; paid plans start around $19 per month"],
  ["Google Gemini API", "Research, pitch writing, reply analysis, live AI check", "Pay as you go, per token, plus a fee per grounded search"],
  ["Jina Reader", "Reads article pages cleanly (falls back to direct fetch)", "Free with rate limits; paid with an API key"],
  ["Hunter.io", "Public email addresses for a site's domain", "Paid plans from about $49 per month; free tier is small"],
  ["GitHub", "Source control", "Free"],
];

const num = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (n: number) => `$${n >= 100 ? Math.round(n).toLocaleString("en-US") : num(n)}`;

function Field({ label, value, onChange, step = 1, hint }: { label: string; value: number; onChange: (n: number) => void; step?: number; hint?: string }) {
  return (
    <label className="block text-[11px] text-ink2">
      {label}
      <input type="number" min={0} step={step} value={value} onChange={(e) => onChange(Math.max(0, +e.target.value || 0))} className="num mt-1 w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[13px] text-ink focus:ring-2 focus:ring-brand focus:outline-none" />
      {hint && <span className="mt-0.5 block text-[10px]">{hint}</span>}
    </label>
  );
}

const Card = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <section className="rounded-2xl border border-hairline bg-surface p-5">
    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink2">{title}</h2>
    {sub && <p className="mt-1 text-[12px] text-ink2">{sub}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

/** What it is built on, what it costs to run, and a calculator the company can edit with current prices. */
export function AboutView() {
  // Usage
  const [brands, setBrands] = useState(10);
  const [articles, setArticles] = useState(25);
  const [discover, setDiscover] = useState(1);
  const [checks, setChecks] = useState(4);
  const [replies, setReplies] = useState(20);
  const [rewrites, setRewrites] = useState(30);
  // Prices (editable assumptions)
  const [pIn, setPIn] = useState(0.3);
  const [pOut, setPOut] = useState(2.5);
  const [pGround, setPGround] = useState(35);
  const [vercel, setVercel] = useState(20);
  const [neon, setNeon] = useState(19);
  const [hunter, setHunter] = useState(49);
  // Manual comparison
  const [manualMin, setManualMin] = useState(32);
  const [reviewMin, setReviewMin] = useState(4);
  const [rate, setRate] = useState(25);

  const use = [1, 0, 0, 0, 0, 0, 0];
  const counts = [brands, brands * articles, brands * discover, brands * checks, replies, rewrites, 0];
  void use;
  const rows = ACTIONS.map((a, i) => {
    const n = counts[i];
    const cost = n * ((a.grounded * pGround) / 1000 + (a.inTok * pIn) / 1e6 + (a.outTok * pOut) / 1e6);
    return { ...a, n, cost };
  });
  const ai = rows.reduce((s, r) => s + r.cost, 0);
  const infra = vercel + neon + hunter;
  const total = ai + infra;
  const totalArticles = brands * articles;
  const perArticle = totalArticles ? total / totalArticles : 0;
  const perBrand = brands ? total / brands : 0;
  const manual = (totalArticles * manualMin * rate) / 60;
  const withTool = (totalArticles * reviewMin * rate) / 60 + total;
  const saved = manual - withTool;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies } as Record<string, string>;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Project &amp; cost</h1>
          <p className="mt-0.5 max-w-2xl text-[13px] text-ink2">What this tool is built on, what it costs to run, and a calculator you can change. Prices below are placeholders to edit: check each provider&apos;s current price list before budgeting.</p>
        </div>
        <Button onClick={() => window.print()}><Printer className="size-3.5" />Print or save as PDF</Button>
      </div>

      <Card title="What was built" sub="Measured from the repository.">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {[[BUILD.files, "source files"], [BUILD.lines.toLocaleString("en-US"), "lines of TypeScript"], [BUILD.apiRoutes, "API endpoints"], [BUILD.components, "UI components"], [BUILD.unitTests, "unit tests"], [BUILD.e2eChecks + "+", "live end-to-end checks"], [BUILD.brandsSeeded, "demo brands"], [BUILD.articlesSeeded, "real articles"]].map(([v, t]) => (
            <div key={t as string} className="rounded-xl bg-tint p-3"><dt className="num text-xl font-semibold tabular-nums">{v}</dt><dd className="text-[11px] text-ink2">{t}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-[12px] text-ink2">Built in one extended AI-assisted session with Claude Code. Rough estimate if written by hand: 4 to 6 engineer-weeks (an estimate, not a measurement).</p>
      </Card>

      <Card title="How it fits together">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          {["Browser (React 19)", "Next.js on Vercel (21 API routes)", "Neon Postgres"].map((t, i) => (
            <span key={t} className="flex items-center gap-2"><span className="rounded-lg border border-hairline bg-tint px-3 py-2 font-medium">{t}</span>{i < 2 && <span className="text-ink2">→</span>}</span>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-ink2">Next.js also calls →</span>
          {["Gemini + Google Search", "Jina Reader", "Hunter.io", "Branly tracker (webhook in)"].map((t) => <span key={t} className="rounded-lg border border-hairline px-3 py-1.5">{t}</span>)}
        </div>
        <p className="mt-3 text-[12px] text-ink2">Long jobs are split into small requests (two articles at a time) so each stays inside the 60 second function limit. Every stage has a hard time cap, and a blocked page still saves a row instead of failing the batch.</p>
      </Card>

      <Card title="Services used">
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[12px]">
          <thead><tr className="text-ink2"><th className="py-1.5 pr-3 font-medium">Service</th><th className="pr-3 font-medium">Used for</th><th className="font-medium">Pricing (check current)</th></tr></thead>
          <tbody>{SERVICES.map(([a, b, c]) => <tr key={a} className="border-t border-hairline"><td className="py-2 pr-3 font-semibold">{a}</td><td className="pr-3">{b}</td><td className="text-ink2">{c}</td></tr>)}</tbody>
        </table></div>
      </Card>

      <Card title="Libraries" sub="Read from package.json at build time.">
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[12px]">
          <thead><tr className="text-ink2"><th className="py-1.5 pr-3 font-medium">Package</th><th className="pr-3 font-medium">Version</th><th className="font-medium">Why</th></tr></thead>
          <tbody>
            {Object.entries(deps).filter(([k]) => PURPOSE[k] || PURPOSE[k.replace("@tailwindcss/", "")]).map(([k, v]) => (
              <tr key={k} className="border-t border-hairline"><td className="num py-1.5 pr-3 tabular-nums">{k}</td><td className="num pr-3 tabular-nums">{v.replace(/^[\^~]/, "")}</td><td className="text-ink2">{PURPOSE[k]}</td></tr>
            ))}
          </tbody>
        </table></div>
      </Card>

      <Card title="Cost calculator" sub="Change any number. Results update instantly. AI cost uses the calls each action really makes (table below).">
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Monthly usage</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Brands onboarded" value={brands} onChange={setBrands} />
              <Field label="Articles per brand" value={articles} onChange={setArticles} />
              <Field label="Discover More runs per brand" value={discover} onChange={setDiscover} />
              <Field label="Live AI checks per brand" value={checks} onChange={setChecks} />
              <Field label="Editor replies analysed" value={replies} onChange={setReplies} />
              <Field label="AI pitch rewrites" value={rewrites} onChange={setRewrites} />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Price assumptions</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Model input, $ per 1M tokens" value={pIn} step={0.05} onChange={setPIn} hint="Placeholder" />
              <Field label="Model output, $ per 1M tokens" value={pOut} step={0.1} onChange={setPOut} hint="Placeholder" />
              <Field label="Grounded search, $ per 1,000" value={pGround} onChange={setPGround} hint="Placeholder" />
              <Field label="Vercel, $ per month" value={vercel} onChange={setVercel} hint="Pro, 1 seat" />
              <Field label="Neon, $ per month" value={neon} onChange={setNeon} hint="Paid plan" />
              <Field label="Hunter, $ per month" value={hunter} onChange={setHunter} hint="Paid plan" />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink2">Compared with doing it by hand</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Minutes per article by hand" value={manualMin} onChange={setManualMin} hint="Find contact + write pitch" />
              <Field label="Minutes to review with the tool" value={reviewMin} onChange={setReviewMin} />
              <Field label="Hourly cost, $" value={rate} onChange={setRate} />
            </div>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[usd(total), "total per month"], [usd(ai), "AI usage"], [usd(infra), "hosting and data"], [usd(perBrand), "per brand"], [`${num(perArticle * 100, 1)}¢`, "per article, all-in"], [usd(manual), "same work by hand"], [usd(Math.max(saved, 0)), "saved per month"], [saved > 0 ? `${num(manual / Math.max(withTool, 1), 1)}×` : "—", "cheaper than by hand"]].map(([v, t]) => (
            <div key={t as string} className="rounded-xl bg-tint p-3"><dt className="num text-xl font-semibold tabular-nums">{v}</dt><dd className="text-[11px] text-ink2">{t}</dd></div>
          ))}
        </dl>

        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-[12px]">
          <thead><tr className="text-ink2"><th className="py-1.5 pr-3 font-medium">Action</th><th className="pr-3 text-right font-medium">Runs / month</th><th className="pr-3 text-right font-medium">Grounded searches</th><th className="pr-3 text-right font-medium">Model calls</th><th className="pr-3 text-right font-medium">Tokens in / out</th><th className="text-right font-medium">Cost</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.action} className="border-t border-hairline"><td className="py-2 pr-3">{r.action}<span className="block text-[10px] text-ink2">{r.other}</span></td><td className="num pr-3 text-right tabular-nums">{r.n}</td><td className="num pr-3 text-right tabular-nums">{r.grounded}</td><td className="num pr-3 text-right tabular-nums">{r.gen}</td><td className="num pr-3 text-right tabular-nums">{r.inTok.toLocaleString("en-US")} / {r.outTok.toLocaleString("en-US")}</td><td className="num text-right tabular-nums">{usd(r.cost)}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="mt-3 text-[11px] text-ink2">Token counts are estimates from the prompts and typical article length. Hosting and data plans are flat monthly fees; free tiers can lower them to $0 at small scale. The model in use is set by the GEMINI_MODEL environment variable: use that model&apos;s current price.</p>
      </Card>

      <Card title="Limits to know about (honest list)">
        <ul className="list-disc space-y-1.5 pl-5 text-[13px]">
          <li><b>No login yet.</b> Anyone with the link can use the app and call the API. Add authentication before real client data goes in.</li>
          <li><b>AI-researched facts can be wrong or stale.</b> Prices and claims were checked once against live search; a few were corrected. Re-check before sending.</li>
          <li><b>Some sites block automated reading.</b> Those articles save with template drafts and placeholder contacts instead of guesses.</li>
          <li><b>Visibility percentages are illustrative.</b> The &quot;Ask AI right now&quot; check is real but a single sample from one engine.</li>
          <li><b>Emails are only shown when a public page lists them.</b> No address is ever guessed.</li>
        </ul>
      </Card>

      <Card title="Suggested next steps">
        <ol className="list-decimal space-y-1.5 pl-5 text-[13px]">
          <li>Add sign-in and a shared secret on the Branly webhook.</li>
          <li>Move long jobs to a background queue so a 50-article run needs no open browser tab.</li>
          <li>Connect Branly&apos;s real tracker so visibility numbers come from live data, not the baseline.</li>
          <li>Send mail from the team&apos;s own mailbox (Gmail or Microsoft 365 API) and track opens and replies automatically.</li>
        </ol>
      </Card>
    </div>
  );
}
