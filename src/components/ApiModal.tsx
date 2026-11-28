"use client";

import { useState } from "react";
import type { Brand, Publication } from "@/lib/types";
import { Button, CopyButton, Modal } from "./ui";

function Code({ text }: { text: string }) {
  return (
    <div className="relative">
      <pre className="max-h-56 overflow-auto rounded-lg border border-hairline bg-canvas p-3 pr-16 font-mono text-[11px] leading-relaxed">{text}</pre>
      <div className="absolute right-2 top-2"><CopyButton text={text} /></div>
    </div>
  );
}

export function ApiModal({ brand, pubs, onClose }: { brand: Brand; pubs: Publication[]; onClose: () => void }) {
  const base = typeof window !== "undefined" ? window.location.origin : "https://branly-ai.vercel.app";
  const endpoint = `${base}/api/integrations/branly-sync`;
  const sample = {
    brandName: brand.name,
    brandDomain: brand.domain,
    trackedPrompt: brand.visibility?.question ?? `Best ${brand.category.toLowerCase()} in India`,
    aiEngines: ["ChatGPT", "Gemini", "Perplexity"],
    callbackUrl: "https://your-system.example.com/branly-results",
    citedGaps: [
      ...pubs.filter((p) => !p.brandMentioned).slice(0, 2).map((p) => ({ url: p.articleUrl, competitorsCited: p.competitorsMentioned.slice(0, 3), citationShare: 0.42 })),
    ],
  };
  if (!sample.citedGaps.length) sample.citedGaps.push({ url: "https://www.example.com/best-products", competitorsCited: brand.competitors.slice(0, 2), citationShare: 0.4 });
  const json = JSON.stringify(sample, null, 2);
  const curl = `curl -X POST "${endpoint}" \\\n  -H "Content-Type: application/json" \\\n  -H "x-branly-key: $BRANLY_SYNC_KEY" \\\n  -d '${JSON.stringify(sample)}'`;
  const [res, setRes] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const test = async () => {
    setBusy(true);
    setRes(null);
    try {
      const r = await fetch(`${endpoint}?dryRun=1`, { method: "POST", headers: { "Content-Type": "application/json" }, body: json });
      setRes(`${r.status} ${JSON.stringify(await r.json(), null, 2)}`);
    } catch (e) {
      setRes((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal wide title="API & Branly Webhook" subtitle="Connect Branly's Visibility Tracker so cited gaps land here automatically." onClose={onClose}>
      <div className="space-y-4 text-[13px]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-ink2">Endpoint</p>
          <div className="mt-1 flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-lg bg-tint px-3 py-2 font-mono text-xs">POST {endpoint}</code><CopyButton text={endpoint} /></div>
          <p className="mt-1 text-[11px] text-ink2">Auth: header <code>x-branly-key</code> (or <code>Authorization: Bearer</code>) once <code>BRANLY_SYNC_KEY</code> is set on the server. Until then the endpoint is open. Add <code>?wait=1</code> to ingest inline, <code>?dryRun=1</code> to validate only.</p>
        </div>
        <div><p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink2">Payload (built from {brand.name})</p><Code text={json} /></div>
        <div><p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink2">curl</p><Code text={curl} /></div>
        <ul className="list-disc space-y-0.5 pl-5 text-[12px] text-ink2">
          <li>Brand is matched by <code>brandDomain</code>; if it is new, it is researched and created.</li>
          <li>Each <code>citedGaps[].url</code> becomes a publication (up to 100 per call). URLs already tracked are skipped.</li>
          <li><code>callbackUrl</code> is optional. When analysis finishes, the results (plan, priority, contacts with sources) are POSTed there. OpenAPI spec: <a className="text-brand underline" href="/api/openapi.json" target="_blank" rel="noreferrer">/api/openapi.json</a>.</li>
          <li>Default response is <b>202</b>: template drafts exist at once; contacts, route and pitches finish in the background.</li>
        </ul>
        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={test} disabled={busy}>{busy ? "Validating…" : "Validate sample (dry run)"}</Button>
          <span className="text-[11px] text-ink2">Writes nothing.</span>
        </div>
        {res && <pre className="max-h-48 overflow-auto rounded-lg border border-hairline bg-canvas p-3 font-mono text-[11px]">{res}</pre>}
      </div>
    </Modal>
  );
}
