"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Radar } from "lucide-react";

function Form() {
  const next = useSearchParams().get("next") ?? "/";
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error ?? "Could not sign in");
      window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-[14px] focus:ring-2 focus:ring-brand focus:outline-none";
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-hairline bg-surface p-7 shadow-xl">
        <p className="flex items-center gap-2 text-[15px] font-semibold tracking-tight"><Radar className="size-4 text-brand" />Branly<span className="text-brand">AI</span></p>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-[13px] text-ink2">Publication Outreach Engine</p>
        <label className="mt-5 block text-[12px] font-medium text-ink2">Username<input className={field} value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" autoFocus /></label>
        <label className="mt-3 block text-[12px] font-medium text-ink2">Password<input className={field} type="password" value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        <button type="submit" disabled={busy || !password} className="mt-5 h-10 w-full rounded-lg bg-brand-solid text-[14px] font-semibold text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><Form /></Suspense>;
}
