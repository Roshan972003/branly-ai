import { NextResponse } from "next/server";
import { getStore } from "@/db/store";

export const maxDuration = 60;

/** POST { reset: true } wipes all rows and re-seeds the 3 demo brands. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { reset?: boolean } | null;
  const store = getStore();
  if (!body?.reset) return NextResponse.json({ error: "Pass { reset: true } to reseed" }, { status: 400 });
  await store.reset();
  return NextResponse.json({ ok: true, source: store.source });
}
