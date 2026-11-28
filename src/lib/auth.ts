/** Optional shared login. Off unless APP_PASSWORD is set. Uses Web Crypto so it runs in the proxy and in routes. */
export const SESSION_COOKIE = "branly_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export const authEnabled = () => !!process.env.APP_PASSWORD;

const enc = new TextEncoder();
async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Stateless session value. It changes whenever the username or password changes, which signs everyone out. */
export const sessionToken = () => hmac(`${process.env.APP_PASSWORD ?? ""}|${process.env.APP_USERNAME ?? ""}`, "branly-session-v1");

/** Constant-time comparison of two strings by comparing their keyed hashes. */
async function same(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([hmac("cmp", a), hmac("cmp", b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

export async function credentialsOk(user: string, pass: string): Promise<boolean> {
  const wantUser = process.env.APP_USERNAME ?? "";
  const userOk = wantUser ? await same(user.trim(), wantUser) : true;
  const passOk = await same(pass, process.env.APP_PASSWORD ?? "");
  return userOk && passOk;
}

export async function validSession(cookie: string | undefined): Promise<boolean> {
  return !!cookie && (await same(cookie, await sessionToken()));
}

/** Paths that stay open when login is on. The Branly webhook has its own API key, and the OpenAPI file is documentation only. */
export const isPublicPath = (p: string) =>
  p === "/login" || p.startsWith("/api/auth/") || p === "/api/openapi.json" || p === "/api/integrations/branly-sync";
