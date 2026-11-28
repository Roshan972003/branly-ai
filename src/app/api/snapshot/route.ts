import { NextResponse } from "next/server";
import { getStore } from "@/db/store";

export const dynamic = "force-dynamic";

/** Always the current data, never a cached copy. */
export async function GET() {
  return NextResponse.json(await getStore().getSnapshot(), { headers: { "Cache-Control": "no-store, max-age=0" } });
}
