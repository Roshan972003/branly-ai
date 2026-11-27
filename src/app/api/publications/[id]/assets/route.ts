import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/db/store";
import { PERSONAS } from "@/lib/types";

const schema = z.object({
  personaMode: z.enum(PERSONAS),
  pitchSubject: z.string(),
  pitchBody: z.string(),
  publicationBlurb: z.string(),
  followUpDay4Subject: z.string(),
  followUpDay4Body: z.string(),
  followUpDay9Subject: z.string(),
  followUpDay9Body: z.string(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  const { personaMode, ...fields } = parsed.data;
  try {
    return NextResponse.json(await getStore().saveAsset(id, personaMode, fields));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 404 });
  }
}
