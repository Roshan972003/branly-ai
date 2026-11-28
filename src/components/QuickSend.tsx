"use client";

import type { PersonaMode, Publication } from "@/lib/types";
import type { QueueItem } from "@/lib/queue";
import { GmailButton, type Stage } from "./drawer/GmailButton";

/** One-click send for the next message in the sequence. Opens Gmail (or copies and opens the contact page) and moves the row forward. */
export function QuickSend({ pub, persona, kind, onSent }: { pub: Publication; persona: PersonaMode; kind: QueueItem["kind"]; onSent: (id: string, stage: Stage, how: "gmail" | "fallback") => void }) {
  const a = pub.assets[persona];
  if (!a || (kind !== "pitch" && kind !== "followup")) return null;
  const s = pub.outreachStatus;
  const day4 = kind === "followup" && s === "Day 0 Sent";
  const day9 = kind === "followup" && s === "Follow-up #1";
  const stage: Stage = day9 ? "day9" : day4 ? "day4" : "day0";
  const subject = day9 ? a.followUpDay9Subject : day4 ? a.followUpDay4Subject : a.pitchSubject;
  const body = day9 ? a.followUpDay9Body : day4 ? a.followUpDay4Body : a.pitchBody;
  return <GmailButton pub={pub} subject={subject} body={body} stage={stage} onSent={(st, how) => onSent(pub.id, st, how)} label={kind === "pitch" ? "Send pitch" : "Send follow-up"} />;
}
