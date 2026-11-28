
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" };
export const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };

/** Strips tracking params and fragments so the same article is never ingested twice. */
export function normalizeUrl(u: string): string | null {
  try {
    const x = new URL(u.trim());
    if (!/^https?:$/.test(x.protocol)) return null;
    x.hash = "";
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)) x.searchParams.delete(k);
    x.hostname = x.hostname.toLowerCase();
    x.pathname = x.pathname.replace(/\/+$/, "") || "/";
    return x.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** Follows redirects (Google grounding links resolve to the real article). Null when the page is gone. Bot-blocking and timeouts keep the URL. */
export async function resolveUrl(url: string, ms = 8_000): Promise<string | null> {
  try {
    const res = await fetch(url, { redirect: "follow", headers: UA, signal: AbortSignal.timeout(ms) });
    if (res.status === 404 || res.status === 410 || res.status >= 500) return null;
    return res.url || url;
  } catch (e) {
    return (e as Error).name === "TimeoutError" && !/vertexaisearch/.test(url) ? url : null;
  }
}
