import type { Brand, OutreachStatus, PersonaMode, Publication, ReplyThread, RouteType } from "./types";
import { pickRecipient } from "./copy";

export const INTENT_STATUS: Record<ReplyThread["intent"], OutreachStatus> = {
  "Ready to List": "Replied · Proof Needed",
  "Review Sample Requested": "Replied · Sample Requested",
  "Commercial / Rate Card Redirect": "Commercial Review",
  "Needs Spec / Lab Proof": "Replied · Proof Needed",
  "Forwarded / New Contact": "Replied · Redirected",
  "Soft Brush-Off / Locked": "Replied · Locked",
};

/** Four realistic editor replies for the test panel, tailored to the brand and article. */
export function replyPresets(brand: Brand, pub: Publication) {
  const who = pickRecipient(pub);
  const name = who && !/^unresolved/i.test(who.fullName) ? who.fullName.split(" ")[0] : "there";
  const to = (b: string) => `Hi,\n\n${b}\n\nThanks,\n${name}`;
  return [
    { label: "Send us a sample unit", text: to(`Thanks for reaching out. We would need to test ${brand.name} before listing it. Can you send a unit to our office? Please share the sizes or variants available.`) },
    { label: "Share verified pricing & proof", text: to(`Interesting. Before we consider it, send the verified price, the ratings source and any lab or spec data. We do not list anything we cannot back up.`) },
    { label: "Redirecting to affiliate desk", text: to(`We handle brand inclusions through our partnerships team. Please write to the affiliate desk for rates and the affiliate network terms.`) },
    { label: "Locked until next refresh", text: to(`Thanks, but "${pub.articleTitle}" is locked until our next refresh cycle next month. Ping me then.`) },
  ];
}

/** Keyword fallback used when no Gemini key is available or the call fails. */
export function heuristicReply(brand: Brand, pub: Publication, reply: string, sender: string, persona: PersonaMode): Omit<ReplyThread, "id" | "receivedAt" | "rawReply" | "persona" | "senderName"> {
  const t = reply.toLowerCase();
  const intent: ReplyThread["intent"] =
    /sample|unit|send us|test .* before|ship/.test(t) ? "Review Sample Requested"
    : /affiliate|rate card|rates|brand studio|partnership|advertis|sponsored/.test(t) ? "Commercial / Rate Card Redirect"
    : /price|pricing|lab|spec|data|proof|verified|ratings?/.test(t) ? "Needs Spec / Lab Proof"
    : /forward|colleague|reach out to|cc'?d|speak to|contact\s+\w+@/.test(t) ? "Forwarded / New Contact"
    : /locked|next (month|quarter)|refresh cycle|not (now|at this time)|no plans|pass/.test(t) ? "Soft Brush-Off / Locked"
    : "Ready to List";
  const win = { "Ready to List": 80, "Review Sample Requested": 72, "Commercial / Rate Card Redirect": 48, "Needs Spec / Lab Proof": 58, "Forwarded / New Contact": 40, "Soft Brush-Off / Locked": 18 }[intent];
  const route: RouteType | null = intent === "Review Sample Requested" ? "Review Sample" : intent === "Commercial / Rate Card Redirect" ? "Sponsored Placement" : null;
  const proof = brand.valueProps.slice(0, 2).map((v) => v.replace(/\.$/, "")).join(". ");
  const first = sender.split(" ")[0] || "there";
  const sign = persona === "branly_agency" ? `Best,\n[Your name]\nAI Visibility & Media Desk, Branly AI\noutreach@branly.ai` : `Best,\n[Your name]\n${brand.name} Partnerships & PR Team\n${brand.domain}`;
  const body: Record<ReplyThread["intent"], string> = {
    "Ready to List": `Thanks. Here is the blurb in your format:\n\n${proof}.\n\nTell me what else you need to add ${brand.name}.`,
    "Review Sample Requested": `Happy to send a unit. No strings. Please confirm the delivery address and the size or variant you want. Proof points for your notes: ${proof}.`,
    "Commercial / Rate Card Redirect": `Understood. I will write to the partnerships desk. Please share the rate card and affiliate network terms. For context: ${proof}.`,
    "Needs Spec / Lab Proof": `Here is the proof: ${proof}. I can send the full data sheet and the method. Which format do you want?`,
    "Forwarded / New Contact": `Thank you for the pointer. I will write to them directly and mention your name.`,
    "Soft Brush-Off / Locked": `Understood. I will check back before the refresh. One number for your notes: ${proof.split(".")[0]}.`,
  };
  const tailored = `Hi ${first},\n\n${body[intent]}\n\n${sign}`;
  const fu1 = intent === "Review Sample Requested" ? `Hi ${first},\n\nChecking that the unit arrived. Tell me if you need a different size or the data sheet.\n\n${sign}` : `Hi ${first},\n\nFollowing up on my last note. Did the ${intent === "Needs Spec / Lab Proof" ? "proof" : "details"} cover what you needed?\n\n${sign}`;
  const fu2 = `Hi ${first},\n\nLast note from me on "${pub.articleTitle}". If it helps, I can send the comparison row ready to paste. If the timing is wrong, say so and I will stop.\n\n${sign}`;
  return {
    intent, sentiment: win >= 60 ? "Positive" : win >= 35 ? "Neutral" : "Negative", winProbability: win,
    summary: `${intent}. Template analysis, add a Gemini key for deeper reading.`,
    decodedIntent: intent === "Soft Brush-Off / Locked" ? "Polite no for now. The page is not open to changes until the next cycle." : intent === "Ready to List" ? "Open to listing. Wants the blurb in house format." : "The editor wants evidence or a route before committing.",
    hiddenObjections: intent === "Needs Spec / Lab Proof" ? ["Needs a verified price", "Needs lab or spec proof", "Needs a ratings source"] : intent === "Review Sample Requested" ? ["Needs a physical unit", "Needs the right size or variant"] : intent === "Commercial / Rate Card Redirect" ? ["Needs the affiliate network terms", "Needs a rate card"] : intent === "Soft Brush-Off / Locked" ? ["Page locked until the next refresh"] : [],
    recommendedMove: { "Ready to List": "Send the publication-shaped blurb and the comparison row.", "Review Sample Requested": "Dispatch a unit and send the proof sheet.", "Commercial / Rate Card Redirect": "Write to the partnerships desk and ask for the rate card.", "Needs Spec / Lab Proof": "Send verified price, ratings source and lab data.", "Forwarded / New Contact": "Email the new contact and cite the referral.", "Soft Brush-Off / Locked": "Diary a check-in before the next refresh." }[intent],
    routeShift: route && route !== pub.routeType ? route : null,
    tailoredReply: tailored, updatedFollowUp1: fu1, updatedFollowUp2: fu2, engine: "template",
  };
}
