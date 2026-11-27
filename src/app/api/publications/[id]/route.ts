import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { STATUSES } from "@/lib/types";

const schema = z.object({ outreachStatus: z.enum(STATUSES) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  try {
    await getStore().setStatus(id, parsed.data.outreachStatus);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
  }
}
