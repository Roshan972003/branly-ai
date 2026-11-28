export const REGIONS = ["IN", "GLOBAL"] as const;
export const ROUTES = [
  "Editorial Update",
  "Review Sample",
  "Expert Quote / Data",
  "Affiliate Program",
  "Sponsored Placement",
] as const;
export const STATUSES = [
  "Ready to Pitch",
  "Day 0 Sent",
  "Follow-up #1",
  "Follow-up #2",
  "Listed",
  "Commercial Review",
  "Replied · Sample Requested",
  "Replied · Proof Needed",
  "Replied · Redirected",
  "Replied · Locked",
] as const;
export const REPLY_INTENTS = [
  "Ready to List",
  "Review Sample Requested",
  "Commercial / Rate Card Redirect",
  "Needs Spec / Lab Proof",
  "Forwarded / New Contact",
  "Soft Brush-Off / Locked",
] as const;
export const ROLES = ["Author", "Section Editor", "Affiliate / Partnerships"] as const;
export const VERIFICATIONS = [
  "Verified Public Source",
  "Masthead Confirmed",
  "Likely Address (Unverified)",
  "Needs Manual LinkedIn",
] as const;
export const PERSONAS = ["branly_agency", "brand_direct"] as const;

export type Region = (typeof REGIONS)[number];
export type RouteType = (typeof ROUTES)[number];
export type OutreachStatus = (typeof STATUSES)[number];
export type RoleCategory = (typeof ROLES)[number];
export type VerificationStatus = (typeof VERIFICATIONS)[number];
export type PersonaMode = (typeof PERSONAS)[number];

export const DIAGNOSES = ["Missing from answer", "Named last", "Outdated price"] as const;
export interface LiveCheck {
  checkedAt: string;
  engine: string;
  question: string;
  mentioned: boolean;
  /** Position of the brand among all brands the answer named (1 = first). */
  position: number | null;
  brandsNamed: string[];
  answer: string;
  sources: { title: string; url: string; domain: string; tracked: boolean }[];
}

export interface Visibility {
  question: string;
  diagnosis: (typeof DIAGNOSES)[number];
  visibilityPct: number;
  leader: string;
  leaderPct: number;
  avgRank: number;
  sentiment: number;
  /** Illustrative inputs for the Citation Gap Upside estimate. */
  engines?: string[];
  /** A real measurement: one live Gemini + Google Search answer to the tracked buyer question. */
  live?: LiveCheck;
  monthlyAnswers?: number;
  baseCtr?: number;
  /** Share of tracked answers naming each brand (the active brand and its rivals). */
  shares: { name: string; pct: number; rank?: number; sentiment?: number }[];
}

export const INTEGRATION_EVENTS = ["listed", "reply", "batch_done"] as const;
export interface Integrations {
  /** HTTPS endpoint that receives event notifications (Slack-compatible, Microsoft Teams, Zapier, Make, n8n or any webhook). */
  webhookUrl?: string;
  format?: "slack" | "json";
  events?: (typeof INTEGRATION_EVENTS)[number][];
}

export interface Brand {
  id: string;
  name: string;
  domain: string;
  category: string;
  competitors: string[];
  valueProps: string[];
  voiceGuide: string;
  visibility?: Visibility | null;
  integrations?: Integrations | null;
  createdAt: string;
}

export interface ArticleAnatomy {
  wordCountAvg: number;
  formatStyle: string;
  keyFields: string[];
  affiliateNetwork: string | null;
  evidenceSnippet: string;
  sourceUrl: string;
  /** ISO date the article was published or last updated, when known. */
  publishedAt?: string | null;
  /** When the outreach status last changed. Drives follow-up due dates. */
  statusChangedAt?: string;
  /** How this article was found: the buyer prompt, engines and rivals from Branly tracking or the harvester. */
  citation?: { prompt?: string; engines?: string[]; competitors?: string[]; share?: number };
  scrapeMethod?: "Jina" | "Direct Fetch" | "URL Context" | "Search Index Fallback";
}

export interface Contact {
  id: string;
  publicationId: string;
  fullName: string;
  roleCategory: RoleCategory;
  jobTitle: string;
  email: string | null;
  linkedinUrl: string | null;
  contactFormUrl: string | null;
  verificationStatus: VerificationStatus;
  provenanceUrl: string;
  provenanceSnippet: string;
  confidenceScore: number;
}

export interface OutreachAsset {
  id: string;
  publicationId: string;
  personaMode: PersonaMode;
  pitchSubject: string;
  pitchBody: string;
  publicationBlurb: string;
  followUpDay4Subject: string;
  followUpDay4Body: string;
  followUpDay9Subject: string;
  followUpDay9Body: string;
  updatedAt: string;
}

export type AssetFields = Omit<OutreachAsset, "id" | "publicationId" | "personaMode" | "updatedAt">;

export interface ReplyThread {
  id: string;
  receivedAt: string;
  senderName: string;
  rawReply: string;
  persona: PersonaMode;
  intent: (typeof REPLY_INTENTS)[number];
  sentiment: "Positive" | "Neutral" | "Negative";
  winProbability: number;
  summary: string;
  decodedIntent: string;
  hiddenObjections: string[];
  recommendedMove: string;
  routeShift: RouteType | null;
  tailoredReply: string;
  updatedFollowUp1: string;
  updatedFollowUp2: string;
  engine: "gemini" | "template";
}

export interface Publication {
  id: string;
  brandId: string;
  domain: string;
  name: string;
  region: Region;
  articleTitle: string;
  articleUrl: string;
  brandMentioned: boolean;
  competitorsMentioned: string[];
  routeType: RouteType;
  listingCriteria: string[];
  articleAnatomy: ArticleAnatomy;
  outreachStatus: OutreachStatus;
  createdAt: string;
  contacts: Contact[];
  assets: Partial<Record<PersonaMode, OutreachAsset>>;
  replyThreads?: ReplyThread[];
}

export interface Snapshot {
  brands: Brand[];
  publications: Publication[];
  source: "neon" | "local";
}

export const PERSONA_LABEL: Record<PersonaMode, string> = {
  branly_agency: "Branly AI Desk",
  brand_direct: "Client Direct",
};
