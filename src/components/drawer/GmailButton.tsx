"use client";

import { Mail } from "lucide-react";
import type { Publication } from "@/lib/types";
import { pickRecipient } from "@/lib/copy";
import { Button } from "../ui";
import { notify } from "@/lib/notify";

export type Stage = "day0" | "day4" | "day9";

/** Opens a Gmail compose window to the best public email; with none on file, copies the message and opens LinkedIn or the contact form. */
export function GmailButton({ pub, subject, body, stage, onSent, label = "Open in Gmail" }: { pub: Publication; subject: string; body: string; stage: Stage | null; onSent?: (stage: Stage, how: "gmail" | "fallback") => void; label?: string }) {
  const go = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const best = pickRecipient(pub);
    const to = best?.email ? best : pub.contacts.find((c) => c.email);
    if (to?.email) {
      const q = `view=cm&fs=1&to=${encodeURIComponent(to.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.open(`https://mail.google.com/mail/?${q}`, "_blank", "noopener");
      if (stage) onSent?.(stage, "gmail"); else notify("Opened reply in Gmail");
      return;
    }
    const target = best?.linkedinUrl || best?.contactFormUrl || pub.contacts.find((c) => c.linkedinUrl || c.contactFormUrl)?.linkedinUrl || pub.contacts.find((c) => c.contactFormUrl)?.contactFormUrl;
    if (target) window.open(target, "_blank", "noopener");
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    } catch { /* clipboard blocked: the draft is still on screen */ }
    if (stage) onSent?.(stage, "fallback"); else notify("Reply copied, contact page opened");
  };
  return (
    <Button size="sm" onClick={go} title="Open in Gmail (copies the pitch and opens LinkedIn or the contact form if no public email is on file)">
      <Mail className="size-3.5" />
      {label}
    </Button>
  );
}
