import { NextResponse } from "next/server";
import { z } from "zod";
import { authEnabled, credentialsOk, SESSION_COOKIE, SESSION_SECONDS, sessionToken } from "@/lib/auth";

const body = z.object({ username: z.string().max(100).optional().default(""), password: z.string().min(1).max(200) });

export async function POST(req: Request) {
  if (!authEnabled()) return NextResponse.json({ ok: true, note: "Login is not enabled" });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter your password" }, { status: 400 });
  if (!(await credentialsOk(parsed.data.username, parsed.data.password))) {
    await new Promise((r) => setTimeout(r, 600)); // slows guessing
    return NextResponse.json({ ok: false, error: "Wrong username or password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await sessionToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
  return res;
}
