import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";

const list = z.array(z.string().trim().min(1)).max(30);
const schema = z.object({
  name: z.string().trim().min(1),
  domain: z.string().trim().min(1),
  category: z.string().trim().min(1),
  competitors: list,
  valueProps: list,
  voiceGuide: z.string(),
});

export async function PUT(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid brand" }, { status: 400 });
  return NextResponse.json(await getStore().updateBrand(parsed.data));
}
