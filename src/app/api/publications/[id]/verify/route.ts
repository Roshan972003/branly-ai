import { after, NextResponse } from "next/server";
import { sendEvent } from "@/lib/notify-server";
import { getStore } from "@/db/store";
import { directFetch, jina } from "@/lib/pipeline/scraper";
import { mentionsBrand } from "@/lib/mention";

export const maxDuration = 30;

/** Fetches the live article (Jina 6s, then direct fetch) and checks whether the brand now appears. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = getStore();
  const { brands, publications } = await store.getSnapshot();
  const pub = publications.find((p) => p.id === id);
  const brand = brands.find((b) => b.id === pub?.brandId);
  if (!pub || !brand) return NextResponse.json({ error: "Publication not found" }, { status: 404 });

  let text = "";
  try {
    text = await jina(pub.articleUrl, 6_000);
  } catch {
    try {
      text = await directFetch(pub.articleUrl);
    } catch {
      return NextResponse.json({ error: "Could not fetch the live page. Try again shortly." }, { status: 502 });
    }
  }
  if (text.trim().length < 300 || /^title:.*(404|not found|page unavailable)/im.test(text.slice(0, 300))) {
    return NextResponse.json({ error: "The live page returned no readable article (404 or empty). Check the URL." }, { status: 502 });
  }
  if (!mentionsBrand(text, brand.name, brand.domain)) return NextResponse.json({ listed: false, message: "Not yet listed on live page — follow-up recommended" });
  const at = Math.max(text.toLowerCase().indexOf(brand.name.toLowerCase().split(" ")[0]), 0);

  await store.markListed(id);
  after(() => sendEvent(brand, "listed", { title: `Listed: ${pub.name}`, text: `${brand.name} now appears on ${pub.name}.`, fields: { Article: pub.articleTitle, Status: "Listed" }, url: pub.articleUrl }));
  const snippet = text.slice(Math.max(0, at - 60), at + 100).replace(/\s+/g, " ").trim();
  return NextResponse.json({ listed: true, snippet, message: "Confirmed: Brand mention detected on live page — marked as Listed!" });
}
