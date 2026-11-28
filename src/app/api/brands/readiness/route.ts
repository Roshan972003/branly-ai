import { NextResponse } from "next/server";

export const maxDuration = 20;
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" };

/** Real check of a brand site: does /llms.txt exist, and does the homepage carry Product / Organization JSON-LD. */
export async function GET(req: Request) {
  const d = new URL(req.url).searchParams.get("domain")?.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  if (!d || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return NextResponse.json({ error: "Invalid domain" }, { status: 400 });
  const get = (path: string) => fetch(`https://${d}${path}`, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(6_000) });
  const [llms, home] = await Promise.allSettled([get("/llms.txt"), get("/")]);
  const llmsOk = llms.status === "fulfilled" && llms.value.ok && !/html/i.test(llms.value.headers.get("content-type") ?? "");
  let jsonLd: "product" | "other" | "none" | "unknown" = "unknown";
  if (home.status === "fulfilled" && home.value.ok) {
    const html = (await home.value.text()).slice(0, 400_000);
    const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    jsonLd = blocks.some((b) => /"@type"\s*:\s*"?\[?\s*"?Product/i.test(b)) ? "product" : blocks.length ? "other" : "none";
  }
  return NextResponse.json({ domain: d, llmsTxt: llmsOk, jsonLd });
}
