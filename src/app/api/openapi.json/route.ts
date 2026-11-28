import { NextResponse } from "next/server";
import { openApi } from "@/lib/openapi";

export async function GET(req: Request) {
  return NextResponse.json(openApi(new URL(req.url).origin), { headers: { "Access-Control-Allow-Origin": "*" } });
}
