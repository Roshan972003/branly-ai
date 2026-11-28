import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, isPublicPath, SESSION_COOKIE, validSession } from "@/lib/auth";

/** When APP_PASSWORD is set, everything except the login page needs a valid session. Otherwise the app stays open. */
export async function proxy(request: NextRequest) {
  if (!authEnabled()) return NextResponse.next();
  const path = request.nextUrl.pathname;
  if (isPublicPath(path)) return NextResponse.next();
  if (await validSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (path.startsWith("/api/")) return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  const login = new URL("/login", request.url);
  if (path !== "/") login.searchParams.set("next", path + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|css|js|map)$).*)"],
};
