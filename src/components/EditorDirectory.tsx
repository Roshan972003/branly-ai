"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Publication } from "@/lib/types";
import { Badge, CopyButton, VERIFY_TONE, inputCls } from "./ui";

/** Every resolved editor and writer across the brand's target publications. Unresolved placeholders are left out. */
export function EditorDirectory({ pubs, onOpen }: { pubs: Publication[]; onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const rows = pubs.flatMap((p) => p.contacts.filter((c) => !/^unresolved/i.test(c.fullName)).map((c) => ({ p, c })));
  const shown = rows.filter(({ p, c }) => `${c.fullName} ${c.roleCategory} ${p.name}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Verified Editor Directory</h1>
        <p className="mt-0.5 text-[13px] text-ink2">{rows.length} named contacts across {pubs.length} publications. Public sources only. No email is guessed.</p>
      </div>
      <input className={`${inputCls} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, role or publication" aria-label="Search editors" />
      <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
        <table className="w-full min-w-[780px] text-left text-[13px]">
          <thead><tr className="text-[11px] text-ink2"><th scope="col" className="px-4 py-3 font-medium">Name</th><th scope="col" className="px-3 py-3 font-medium">Role</th><th scope="col" className="px-3 py-3 font-medium">Publication</th><th scope="col" className="px-3 py-3 font-medium">Email</th><th scope="col" className="px-3 py-3 font-medium">Verification</th><th scope="col" className="px-3 py-3 font-medium">Source</th></tr></thead>
          <tbody>
            {shown.map(({ p, c }) => (
              <tr key={c.id} className="border-t border-hairline">
                <th scope="row" className="px-4 py-2.5 text-left font-medium">{c.fullName}</th>
                <td className="whitespace-nowrap px-3 py-2.5 text-ink2">{c.roleCategory}</td>
                <td className="px-3 py-2.5"><button onClick={() => onOpen(p.id)} className="hover:text-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{p.name}</button></td>
                <td className="px-3 py-2.5">{c.email ? <span className="inline-flex items-center gap-1.5"><span className="font-mono text-[11px]">{c.email}</span><CopyButton text={c.email} label="Copy" /></span> : <span className="text-ink2">none public</span>}</td>
                <td className="px-3 py-2.5"><Badge tone={VERIFY_TONE[c.verificationStatus]}>{c.verificationStatus}</Badge></td>
                <td className="px-3 py-2.5"><a href={c.provenanceUrl} target="_blank" rel="noreferrer" aria-label={`Source for ${c.fullName}`} className="text-brand"><ExternalLink className="size-3.5" /></a></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-ink2">No named contacts yet. Add target articles to resolve editors.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
