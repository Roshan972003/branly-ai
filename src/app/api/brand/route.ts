import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";

const list = z.array(z.string().trim().min(1)).max(30);
const fields = {
  name: z.string().trim().min(1),
  domain: z.string().trim().min(1),
  category: z.string().trim().min(1),
  competitors: list,
  valueProps: list,
  voiceGuide: z.string(),
};
const update = z.object({ id: z.string().min(1), ...fields });
const create = z.object(fields);

export async function PUT(req: Request) {
  const parsed = update.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid brand" }, { status: 400 });
  const { id, ...patch } = parsed.data;
  try {
    return NextResponse.json(await getStore().updateBrand(id, patch));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
  }
}

export async function POST(req: Request) {
  const parsed = create.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid brand" }, { status: 400 });
  return NextResponse.json(await getStore().addBrand(parsed.data));
}
