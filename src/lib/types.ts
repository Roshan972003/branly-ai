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
] as const;
export const ROLES = ["Author", "Section Editor", "Affiliate / Partnerships"] as const;
export const VERIFICATIONS = [
  "Verified Public Source",
  "Masthead Confirmed",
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
export interface Visibility {
  question: string;
  diagnosis: (typeof DIAGNOSES)[number];
  visibilityPct: number;
  leader: string;
  leaderPct: number;
  avgRank: number;
  sentiment: number;
  /** Illustrative inputs for the Citation Gap Upside estimate. */
  monthlyAnswers?: number;
  baseCtr?: number;
  /** Share of tracked answers naming each brand (the active brand and its rivals). */
  shares: { name: string; pct: number; rank?: number; sentiment?: number }[];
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
  scrapeMethod?: "Jina" | "Direct Fetch" | "Search Index Fallback";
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
