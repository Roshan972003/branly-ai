import { NextResponse } from "next/server";
import { getStore } from "@/db/store";
import { sendEvent } from "@/lib/notify-server";

export const maxDuration = 15;

/** Sends a sample event so the team can see it arrive. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { brands } = await getStore().getSnapshot();
  const brand = brands.find((b) => b.id === id);
  if (!brand) return NextResponse.json({ ok: false, error: "Unknown brand" }, { status: 404 });
  const r = await sendEvent(brand, "test", { title: "Test notification", text: `This is a test from Branly AI for ${brand.name}. If you can read this, notifications are connected.`, fields: { Brand: brand.name, Domain: brand.domain } });
  return NextResponse.json(r, { status: r.ok ? 200 : r.error === "No webhook set" ? 400 : 502 });
}
