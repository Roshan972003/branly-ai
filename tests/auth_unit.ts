import { credentialsOk, sessionToken, validSession, isPublicPath, authEnabled } from "../src/lib/auth";
(async () => {
let pass = 0, fail = 0;
const eq = (n: string, g: unknown, w: unknown) => { JSON.stringify(g) === JSON.stringify(w) ? pass++ : (fail++, console.log("FAIL", n, g, w)); };
process.env.APP_PASSWORD = "s3cret!"; process.env.APP_USERNAME = "demo";
eq("enabled", authEnabled(), true);
eq("ok creds", await credentialsOk("demo", "s3cret!"), true);
eq("trim user", await credentialsOk(" demo ", "s3cret!"), true);
eq("bad pass", await credentialsOk("demo", "S3cret!"), false);
eq("bad user", await credentialsOk("DEMO", "s3cret!"), false);
eq("empty", await credentialsOk("", ""), false);
const t = await sessionToken();
eq("token is 64 hex", /^[0-9a-f]{64}$/.test(t), true);
eq("valid session", await validSession(t), true);
eq("undefined session", await validSession(undefined), false);
eq("tampered", await validSession(t.slice(0, -1) + (t.endsWith("0") ? "1" : "0")), false);
process.env.APP_PASSWORD = "other"; eq("rotating password invalidates", await validSession(t), false);
process.env.APP_PASSWORD = "s3cret!"; process.env.APP_USERNAME = "";
eq("no username required when unset", await credentialsOk("anything", "s3cret!"), true);
for (const p of ["/login", "/api/auth/login", "/api/openapi.json", "/api/integrations/branly-sync"]) eq("public " + p, isPublicPath(p), true);
for (const p of ["/", "/api/seed", "/api/snapshot", "/api/integrations/status", "/api/calendar", "/api/integrations/branly-syncX/../seed"]) eq("private " + p, isPublicPath(p), false);
delete process.env.APP_PASSWORD; eq("disabled when unset", authEnabled(), false);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

})();
