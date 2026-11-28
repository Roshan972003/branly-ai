import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import {
  PERSONAS,
  REGIONS,
  ROLES,
  ROUTES,
  STATUSES,
  VERIFICATIONS,
  type ArticleAnatomy,
  type Visibility,
  type ReplyThread,
  type Integrations,
} from "@/lib/types";

export const brands = pgTable("brands", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  category: text("category").notNull(),
  competitors: jsonb("competitors").$type<string[]>().notNull().default([]),
  valueProps: jsonb("value_props").$type<string[]>().notNull().default([]),
  voiceGuide: text("voice_guide").notNull().default(""),
  visibility: jsonb("visibility").$type<Visibility | null>(),
  integrations: jsonb("integrations").$type<Integrations | null>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const publications = pgTable("publications", {
  id: text("id").primaryKey(),
  brandId: text("brand_id").notNull().references(() => brands.id),
  domain: text("domain").notNull(),
  name: text("name").notNull(),
  region: text("region", { enum: REGIONS }).notNull(),
  articleTitle: text("article_title").notNull(),
  articleUrl: text("article_url").notNull(),
  brandMentioned: boolean("brand_mentioned").notNull().default(false),
  competitorsMentioned: jsonb("competitors_mentioned").$type<string[]>().notNull().default([]),
  routeType: text("route_type", { enum: ROUTES }).notNull(),
  listingCriteria: jsonb("listing_criteria").$type<string[]>().notNull().default([]),
  articleAnatomy: jsonb("article_anatomy").$type<ArticleAnatomy>().notNull(),
  replyThreads: jsonb("reply_threads").$type<ReplyThread[]>().notNull().default([]),
  outreachStatus: text("outreach_status", { enum: STATUSES }).notNull().default("Ready to Pitch"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contacts = pgTable("contacts", {
  id: text("id").primaryKey(),
  publicationId: text("publication_id").notNull().references(() => publications.id),
  fullName: text("full_name").notNull(),
  roleCategory: text("role_category", { enum: ROLES }).notNull(),
  jobTitle: text("job_title").notNull(),
  email: text("email"),
  linkedinUrl: text("linkedin_url"),
  contactFormUrl: text("contact_form_url"),
  verificationStatus: text("verification_status", { enum: VERIFICATIONS }).notNull(),
  provenanceUrl: text("provenance_url").notNull(),
  provenanceSnippet: text("provenance_snippet").notNull(),
  confidenceScore: integer("confidence_score").notNull(),
});

export const outreachAssets = pgTable("outreach_assets", {
  id: text("id").primaryKey(),
  publicationId: text("publication_id").notNull().references(() => publications.id),
  personaMode: text("persona_mode", { enum: PERSONAS }).notNull(),
  pitchSubject: text("pitch_subject").notNull(),
  pitchBody: text("pitch_body").notNull(),
  publicationBlurb: text("publication_blurb").notNull(),
  followUpDay4Subject: text("follow_up_day4_subject").notNull(),
  followUpDay4Body: text("follow_up_day4_body").notNull(),
  followUpDay9Subject: text("follow_up_day9_subject").notNull(),
  followUpDay9Body: text("follow_up_day9_body").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
