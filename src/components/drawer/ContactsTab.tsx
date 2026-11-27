"use client";

import { ExternalLink, FileText, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Publication } from "@/lib/types";
import { Badge, Button, CopyButton, LinkedInIcon, VERIFY_TONE } from "../ui";

export function ContactsTab({ pub }: { pub: Publication }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-ink2">
        Every contact carries its public source and the exact evidence it was resolved from. Nothing here is guessed.
      </p>
      {pub.contacts.map((c) => {
        const ok = c.verificationStatus !== "Needs Manual LinkedIn";
        const unresolved = /^unresolved/i.test(c.fullName);
        return (
          <article key={c.id} className="rounded-xl border border-hairline bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wide text-ink2">{c.roleCategory}</div>
                <div className="mt-0.5 text-[14px] font-semibold">{c.fullName.replace(/^Unresolved:\s*/i, "")}</div>
                <div className="text-xs text-ink2">{unresolved ? "Not yet resolved" : c.jobTitle}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold leading-none tabular-nums">{c.confidenceScore}</div>
                <div className="text-[10px] text-ink2">confidence</div>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Badge tone={VERIFY_TONE[c.verificationStatus]}>
                {ok ? <ShieldCheck className="size-3" /> : <ShieldAlert className="size-3" />}
                {c.verificationStatus}
              </Badge>
            </div>

            <blockquote className="mt-3 border-l-2 border-hairline pl-3 text-[12px] italic leading-relaxed text-ink2">“{c.provenanceSnippet}”</blockquote>
            <a href={c.provenanceUrl} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11px] text-brand hover:underline">
              <span className="truncate">{c.provenanceUrl}</span>
              <ExternalLink className="size-3 shrink-0" />
            </a>

            <div className="mt-3 flex flex-wrap gap-2">
              {c.email && <CopyButton text={c.email} label="Copy Email" />}
              {!c.email && c.contactFormUrl && (
                <a href={c.contactFormUrl} target="_blank" rel="noreferrer">
                  <Button size="sm">
                    <FileText className="size-3.5" />
                    Editorial Form
                  </Button>
                </a>
              )}
              {c.linkedinUrl && (
                <a href={c.linkedinUrl} target="_blank" rel="noreferrer">
                  <Button size="sm">
                    <LinkedInIcon className="size-3.5" />
                    {ok ? "LinkedIn" : "Find on LinkedIn"}
                  </Button>
                </a>
              )}
              {!c.email && !c.contactFormUrl && !c.linkedinUrl && <span className="text-[11px] text-ink2">No public contact route found.</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
}
