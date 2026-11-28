"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Mail } from "lucide-react";
import type { Publication } from "@/lib/types";
import { pickRecipient } from "@/lib/copy";
import { Button } from "../ui";
import { notify } from "@/lib/notify";

export type Stage = "day0" | "day4" | "day9";

/**
 * Opens the draft in Gmail. With a public email the recipient is filled in; without one the draft still opens and you add
 * the recipient yourself. The menu offers Outlook, the default mail app, copy, and the contact's LinkedIn or contact page.
 */
export function GmailButton({ pub, subject, body, stage, onSent, label = "Open in Gmail" }: { pub: Publication; subject: string; body: string; stage: Stage | null; onSent?: (stage: Stage, how: "gmail" | "fallback") => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const best = pickRecipient(pub);
  const withEmail = best?.email ? best : pub.contacts.find((c) => c.email);
  const to = withEmail?.email ?? "";
  const linked = best?.linkedinUrl || pub.contacts.find((c) => c.linkedinUrl)?.linkedinUrl;
  const page = best?.contactFormUrl || pub.contacts.find((c) => c.contactFormUrl)?.contactFormUrl;
  const enc = encodeURIComponent;

  const done = (how: string) => {
    if (stage) onSent?.(stage, "gmail");
    notify(to ? `Opened in ${how}.` : `Opened in ${how} with the draft. No public email is on file, so add the recipient.`);
  };
  const gmail = () => { window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${enc(to)}&su=${enc(subject)}&body=${enc(body)}`, "_blank", "noopener"); done("Gmail"); };
  const outlook = () => { window.open(`https://outlook.office.com/mail/deeplink/compose?to=${enc(to)}&subject=${enc(subject)}&body=${enc(body)}`, "_blank", "noopener"); done("Outlook"); };
  const mailto = () => { window.location.href = `mailto:${to}?subject=${enc(subject)}&body=${enc(body)}`; done("your mail app"); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`); notify("Message copied."); } catch { notify("Could not copy. Select the text in the editor instead."); }
  };

  const item = "flex w-full items-center px-3 py-2 text-left text-[12px] hover:bg-tint focus-visible:bg-tint focus-visible:outline-none";
  return (
    <span ref={ref} className="relative inline-flex">
      <Button size="sm" onClick={(e) => { e.stopPropagation(); gmail(); }} className="rounded-r-none" title={to ? `Open in Gmail, to ${to}` : "Open in Gmail. No public email is on file, so you add the recipient."}>
        <Mail className="size-3.5" />
        {label}
      </Button>
      <Button size="sm" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} aria-haspopup="menu" aria-expanded={open} aria-label="More ways to send" className="-ml-px w-6 rounded-l-none px-0">
        <ChevronDown className="size-3.5" />
      </Button>
      {open && (
        <div role="menu" className="absolute bottom-full right-0 z-50 mb-1.5 w-56 overflow-hidden rounded-xl border border-hairline bg-surface py-1 shadow-2xl">
          <p className="px-3 py-1.5 text-[10px] text-ink2">{to ? `To: ${to}` : "No public email on file. You add the recipient."}</p>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); gmail(); }}>Gmail</button>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); outlook(); }}>Outlook on the web</button>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); mailto(); }}>Default mail app</button>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); void copy(); }}>Copy the message</button>
          {linked && <a role="menuitem" className={item} href={linked} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>Find them on LinkedIn</a>}
          {page && <a role="menuitem" className={item} href={page} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>Open their contact page</a>}
        </div>
      )}
    </span>
  );
}
