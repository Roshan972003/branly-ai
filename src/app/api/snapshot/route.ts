import { NextResponse } from "next/server";
import { getStore } from "@/db/store";

export async function GET() {
  return NextResponse.json(await getStore().getSnapshot());
}
