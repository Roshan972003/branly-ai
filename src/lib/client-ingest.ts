export interface IngestItem { url: string; buyerPrompt?: string; competitorsCited?: string[]; engines?: string[]; citationShare?: number }
export interface Ev { url?: string; step?: string; message?: string; warnings?: string[]; brandId?: string; urls?: number; found?: number; total?: number; queries?: string[]; done?: boolean; remaining?: IngestItem[]; fatal?: string; progress?: { processed: number; total: number } }

/** Reads an NDJSON response, calling `onEvent` for each line. Throws on {step:"error"}. */
export async function readStream(res: Response, onEvent: (e: Ev) => void) {
  if (!res.ok || !res.body) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Request failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines.filter(Boolean)) {
      const ev = JSON.parse(line) as Ev;
      if (ev.step === "error") throw new Error(ev.message ?? "Request failed");
      onEvent(ev);
    }
  }
}

const rootOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join("."); } catch { return u; } };

/**
 * Ingests any number of URLs in sequential requests of `chunk` URLs, grouped by domain so each request can reuse
 * domain-level contact lookups. Reports overall progress ("Processed 14 of 22").
 */
export async function ingestAll(brandId: string, items: IngestItem[], opts: { force?: boolean; chunk?: number; onEvent?: (e: Ev) => void; onProgress?: (done: number, total: number) => void } = {}) {
  const sorted = [...items].sort((a, b) => rootOf(a.url).localeCompare(rootOf(b.url)));
  const size = opts.chunk ?? 6;
  let done = 0;
  const warnings = new Set<string>();
  let failed = 0;
  opts.onProgress?.(0, sorted.length);
  for (let i = 0; i < sorted.length; i += size) {
    let pending = sorted.slice(i, i + size);
    for (let attempt = 0; pending.length && attempt < 3; attempt++) {
      let left: IngestItem[] = [];
      let handled = 0;
      try {
        const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brandId, items: pending, force: opts.force }) });
        await readStream(res, (ev) => {
        opts.onEvent?.(ev);
        ev.warnings?.forEach((w) => warnings.add(w));
        if (ev.url && (ev.step === "saved" || ev.step === "cached")) handled++;
        if (ev.url && ev.step === "error") { handled++; failed++; }
        if (ev.done) { left = ev.remaining ?? []; if (ev.fatal) warnings.add(`Batch error: ${ev.fatal}`); }
        if (ev.url && (ev.step === "saved" || ev.step === "cached" || ev.step === "error")) opts.onProgress?.(done + handled, sorted.length);
        });
      } catch (e) {
        // A timed-out or failed chunk must not stop the rest. Count its unfinished URLs as failed and move on.
        warnings.add(`${(e as Error).message}. ${pending.length - handled} URL(s) in that group were skipped.`);
        failed += Math.max(pending.length - handled, 0);
        left = [];
      }
      done += handled + (handled < pending.length && !left.length ? pending.length - handled : 0);
      opts.onProgress?.(done, sorted.length);
      pending = left;
    }
  }
  opts.onProgress?.(sorted.length, sorted.length);
  return { warnings: [...warnings], failed };
}

/** Minimal CSV parser: quoted fields, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); if (row.some((x) => x.trim())) rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

/** Reads a Branly tracker export: columns url, buyer_prompt, competitors_cited, ai_engine (any order, header names case-insensitive). */
export function itemsFromCsv(text: string): IngestItem[] {
  const [head, ...rows] = parseCsv(text.replace(/^﻿/, ""));
  if (!head) return [];
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h.trim().toLowerCase().replace(/[\s-]+/g, "_")));
  const iUrl = col("url", "article_url", "cited_url", "link");
  if (iUrl < 0) return [];
  const iPrompt = col("buyer_prompt", "prompt", "tracked_prompt");
  const iComp = col("competitors_cited", "competitors", "competitors_mentioned");
  const iEng = col("ai_engine", "ai_engines", "engine", "engines");
  const list = (v?: string) => (v ?? "").split(/[;|,]/).map((x) => x.trim()).filter(Boolean);
  return rows
    .map((r) => ({ url: (r[iUrl] ?? "").trim(), buyerPrompt: iPrompt >= 0 ? r[iPrompt]?.trim() || undefined : undefined, competitorsCited: iComp >= 0 ? list(r[iComp]) : undefined, engines: iEng >= 0 ? list(r[iEng]) : undefined }))
    .filter((i) => /^https?:\/\//i.test(i.url));
}
