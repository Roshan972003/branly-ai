import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { and, eq, sql as dsql } from "drizzle-orm";
import * as schema from "./schema";
import { brands, contacts, outreachAssets, publications } from "./schema";
import { buildSeed } from "./seed";
import type {
  AssetFields,
  Brand,
  OutreachAsset,
  OutreachStatus,
  PersonaMode,
  Publication,
  Snapshot,
  Visibility,
  Integrations,
  ReplyThread,
  RouteType,
} from "@/lib/types";

export type BrandPatch = Pick<Brand, "name" | "domain" | "category" | "competitors" | "valueProps" | "voiceGuide">;

export interface Store {
  readonly source: "neon" | "local";
  getSnapshot(): Promise<Snapshot>;
  updateBrand(id: string, patch: BrandPatch): Promise<Brand>;
  /** Saves where this brand's event notifications go. */
  setIntegrations(id: string, integrations: Integrations | null): Promise<void>;
  /** Replaces the brand's tracked-prompt snapshot (used by the Branly sync endpoint). */
  setVisibility(id: string, visibility: Visibility): Promise<void>;
  addBrand(patch: BrandPatch & { visibility?: Visibility | null }): Promise<Brand>;
  setStatus(publicationId: string, status: OutreachStatus): Promise<void>;
  /** Logs an analysed reply, moves the row to a reply status, applies a route shift and rewrites the follow-up emails for that persona. */
  applyReply(publicationId: string, thread: ReplyThread, status: OutreachStatus, route: RouteType | null, followUps: Pick<AssetFields, "followUpDay4Subject" | "followUpDay4Body" | "followUpDay9Subject" | "followUpDay9Body">): Promise<void>;
  /** Marks the brand as found on the live page and the row as Listed. */
  markListed(publicationId: string): Promise<void>;
  saveAsset(publicationId: string, persona: PersonaMode, fields: AssetFields): Promise<OutreachAsset>;
  addPublication(pub: Publication): Promise<void>;
  /** Overwrites an analysed publication (same id) with fresh contacts, anatomy and assets. */
  replacePublication(pub: Publication): Promise<void>;
  /** Wipes every brand, publication, contact and asset, then re-seeds the 3 demo brands. */
  reset(): Promise<void>;
}

/* ───────────────────────────── local fallback ───────────────────────────── */

const FILE = path.join(process.cwd(), ".data", "store.json");
type LocalState = { brands: Brand[]; publications: Publication[] };
const newBrand = (patch: BrandPatch & { visibility?: Visibility | null }): Brand => ({ id: `brand_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, ...patch, createdAt: new Date().toISOString() });
const g = globalThis as unknown as { __branlyLocal?: Promise<LocalState> };

async function loadLocal(): Promise<LocalState> {
  try {
    const s = JSON.parse(await fs.readFile(FILE, "utf8")) as LocalState;
    return Array.isArray(s.brands) ? s : buildSeed();
  } catch {
    return buildSeed();
  }
}
async function persist(state: LocalState) {
  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(state, null, 2));
  } catch {
    // read-only filesystem (e.g. serverless): stay in memory
  }
}

function localStore(): Store {
  const state = () => (g.__branlyLocal ??= loadLocal());
  const findPub = (s: LocalState, id: string) => {
    const p = s.publications.find((x) => x.id === id);
    if (!p) throw new Error("Publication not found");
    return p;
  };
  return {
    source: "local",
    async getSnapshot() {
      const s = await state();
      return { ...structuredClone(s), source: "local" };
    },
    async updateBrand(id, patch) {
      const s = await state();
      const i = s.brands.findIndex((b) => b.id === id);
      if (i < 0) throw new Error("Brand not found");
      s.brands[i] = { ...s.brands[i], ...patch };
      await persist(s);
      return structuredClone(s.brands[i]);
    },
    async setIntegrations(id, integrations) {
      const s = await state();
      const b = s.brands.find((x) => x.id === id);
      if (!b) throw new Error("Brand not found");
      b.integrations = integrations;
      await persist(s);
    },
    async setVisibility(id, visibility) {
      const s = await state();
      const b = s.brands.find((x) => x.id === id);
      if (!b) throw new Error("Brand not found");
      b.visibility = visibility;
      await persist(s);
    },
    async addBrand(patch) {
      const s = await state();
      const b = newBrand(patch);
      s.brands.push(b);
      await persist(s);
      return structuredClone(b);
    },
    async applyReply(id, thread, status, route, followUps) {
      const s = await state();
      const p = findPub(s, id);
      p.replyThreads = [thread, ...(p.replyThreads ?? [])];
      p.outreachStatus = status;
      p.articleAnatomy = { ...p.articleAnatomy, statusChangedAt: new Date().toISOString() };
      if (route) p.routeType = route;
      const cur = p.assets[thread.persona];
      if (cur) p.assets[thread.persona] = { ...cur, ...followUps, updatedAt: new Date().toISOString() };
      await persist(s);
    },
    async markListed(id) {
      const s = await state();
      const p = findPub(s, id);
      p.brandMentioned = true;
      p.outreachStatus = "Listed";
      await persist(s);
    },
    async setStatus(id, status) {
      const s = await state();
      const p = findPub(s, id);
      p.outreachStatus = status;
      p.articleAnatomy = { ...p.articleAnatomy, statusChangedAt: new Date().toISOString() };
      await persist(s);
    },
    async saveAsset(id, persona, fields) {
      const s = await state();
      const asset: OutreachAsset = {
        id: `${id}_${persona}`,
        publicationId: id,
        personaMode: persona,
        ...fields,
        updatedAt: new Date().toISOString(),
      };
      findPub(s, id).assets[persona] = asset;
      await persist(s);
      return asset;
    },
    async addPublication(pub) {
      const s = await state();
      s.publications.push(pub);
      await persist(s);
    },
    async replacePublication(pub) {
      const s = await state();
      s.publications = s.publications.map((p) => (p.id === pub.id ? pub : p));
      await persist(s);
    },
    async reset() {
      const s = buildSeed();
      g.__branlyLocal = Promise.resolve(s);
      await persist(s);
    },
  };
}

/* ─────────────────────────────── Neon Postgres ───────────────────────────── */

const DDL = [
  `ALTER TABLE IF EXISTS brands ADD COLUMN IF NOT EXISTS integrations jsonb`,
  `ALTER TABLE IF EXISTS publications ADD COLUMN IF NOT EXISTS reply_threads jsonb NOT NULL DEFAULT '[]'`,
  `ALTER TABLE IF EXISTS brands ADD COLUMN IF NOT EXISTS visibility jsonb`,
  `CREATE TABLE IF NOT EXISTS brands (
    id text PRIMARY KEY, name text NOT NULL, domain text NOT NULL, category text NOT NULL,
    competitors jsonb NOT NULL DEFAULT '[]', value_props jsonb NOT NULL DEFAULT '[]',
    voice_guide text NOT NULL DEFAULT '', visibility jsonb, integrations jsonb, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS publications (
    id text PRIMARY KEY, brand_id text NOT NULL REFERENCES brands(id), domain text NOT NULL, name text NOT NULL,
    region text NOT NULL, article_title text NOT NULL, article_url text NOT NULL,
    brand_mentioned boolean NOT NULL DEFAULT false, competitors_mentioned jsonb NOT NULL DEFAULT '[]',
    route_type text NOT NULL, listing_criteria jsonb NOT NULL DEFAULT '[]', article_anatomy jsonb NOT NULL,
    reply_threads jsonb NOT NULL DEFAULT '[]', outreach_status text NOT NULL DEFAULT 'Ready to Pitch', created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS contacts (
    id text PRIMARY KEY, publication_id text NOT NULL REFERENCES publications(id), full_name text NOT NULL,
    role_category text NOT NULL, job_title text NOT NULL, email text, linkedin_url text, contact_form_url text,
    verification_status text NOT NULL, provenance_url text NOT NULL, provenance_snippet text NOT NULL,
    confidence_score integer NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS outreach_assets (
    id text PRIMARY KEY, publication_id text NOT NULL REFERENCES publications(id), persona_mode text NOT NULL,
    pitch_subject text NOT NULL, pitch_body text NOT NULL, publication_blurb text NOT NULL,
    follow_up_day4_subject text NOT NULL, follow_up_day4_body text NOT NULL,
    follow_up_day9_subject text NOT NULL, follow_up_day9_body text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now())`,
];

function neonStore(url: string): Store {
  const sql = neon(url);
  const db = drizzle(sql, { schema });
  let ready: Promise<void> | null = null;

  const insertChildren = async (p: Pick<Publication, "contacts" | "assets">) => {
    if (p.contacts.length) await db.insert(contacts).values(p.contacts);
    const assets = Object.values(p.assets);
    if (assets.length) await db.insert(outreachAssets).values(assets.map((a) => ({ ...a, updatedAt: new Date(a.updatedAt) })));
  };
  const pubRow = (p: Publication) => ({
    id: p.id, brandId: p.brandId, domain: p.domain, name: p.name, region: p.region,
    articleTitle: p.articleTitle, articleUrl: p.articleUrl, brandMentioned: p.brandMentioned,
    competitorsMentioned: p.competitorsMentioned, routeType: p.routeType,
    listingCriteria: p.listingCriteria, articleAnatomy: p.articleAnatomy,
    replyThreads: p.replyThreads ?? [], outreachStatus: p.outreachStatus, createdAt: new Date(p.createdAt),
  });
  const insertPublication = async (p: Publication) => {
    await db.insert(publications).values(pubRow(p));
    await insertChildren(p);
  };

  const init = async () => {
    for (const ddl of DDL) await sql.query(ddl);
    const existing = await db.select({ id: brands.id }).from(brands).limit(1);
    if (existing.length) return;
    await seedAll();
  };
  const seedAll = async () => {
    const seed = buildSeed();
    await db.insert(brands).values(seed.brands.map((b) => ({ ...b, createdAt: new Date(b.createdAt) })));
    await db.insert(publications).values(seed.publications.map(pubRow));
    await insertChildren({ contacts: seed.publications.flatMap((p) => p.contacts), assets: Object.fromEntries(seed.publications.flatMap((p) => Object.values(p.assets).map((a) => [a.id, a]))) });
  };
  const ensure = () => (ready ??= init().catch((e) => ((ready = null), Promise.reject(e))));

  const toAsset = (r: typeof outreachAssets.$inferSelect): OutreachAsset => ({
    ...r,
    updatedAt: r.updatedAt.toISOString(),
  });

  return {
    source: "neon",
    async getSnapshot() {
      await ensure();
      const [brandRows, pubRows, contactRows, assetRows] = await Promise.all([
        db.select().from(brands).orderBy(brands.createdAt, brands.name),
        db.select().from(publications).orderBy(publications.createdAt, publications.name),
        db.select().from(contacts),
        db.select().from(outreachAssets),
      ]);
      return {
        source: "neon",
        brands: brandRows.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() })),
        publications: pubRows.map((p) => ({
          ...p,
          createdAt: p.createdAt.toISOString(),
          contacts: contactRows.filter((c) => c.publicationId === p.id),
          assets: Object.fromEntries(
            assetRows.filter((a) => a.publicationId === p.id).map((a) => [a.personaMode, toAsset(a)]),
          ),
        })),
      };
    },
    async updateBrand(id, patch) {
      await ensure();
      const [updated] = await db.update(brands).set(patch).where(eq(brands.id, id)).returning();
      if (!updated) throw new Error("Brand not found");
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    },
    async setIntegrations(id, integrations) {
      await ensure();
      const r = await db.update(brands).set({ integrations }).where(eq(brands.id, id)).returning({ id: brands.id });
      if (!r.length) throw new Error("Brand not found");
    },
    async setVisibility(id, visibility) {
      await ensure();
      await db.update(brands).set({ visibility }).where(eq(brands.id, id));
    },
    async addBrand(patch) {
      await ensure();
      const b = newBrand(patch);
      const [row] = await db.insert(brands).values({ ...b, createdAt: new Date(b.createdAt) }).returning();
      return { ...row, createdAt: row.createdAt.toISOString() };
    },
    async applyReply(id, thread, status, route, followUps) {
      await ensure();
      const [row] = await db.select({ t: publications.replyThreads }).from(publications).where(eq(publications.id, id)).limit(1);
      if (!row) throw new Error("Publication not found");
      await db.update(publications).set({ replyThreads: [thread, ...(row.t ?? [])], outreachStatus: status, articleAnatomy: dsql`jsonb_set(${publications.articleAnatomy}, '{statusChangedAt}', to_jsonb(now()::text))`, ...(route ? { routeType: route } : {}) }).where(eq(publications.id, id));
      await db.update(outreachAssets).set({ ...followUps, updatedAt: new Date() }).where(eq(outreachAssets.id, `${id}_${thread.persona}`));
    },
    async markListed(id) {
      await ensure();
      const r = await db.update(publications).set({ brandMentioned: true, outreachStatus: "Listed" }).where(eq(publications.id, id)).returning({ id: publications.id });
      if (!r.length) throw new Error("Publication not found");
    },
    async setStatus(id, status) {
      await ensure();
      const r = await db.update(publications).set({ outreachStatus: status, articleAnatomy: dsql`jsonb_set(${publications.articleAnatomy}, '{statusChangedAt}', to_jsonb(now()::text))` }).where(eq(publications.id, id)).returning({ id: publications.id });
      if (!r.length) throw new Error("Publication not found");
    },
    async saveAsset(id, persona, fields) {
      await ensure();
      const row = { id: `${id}_${persona}`, publicationId: id, personaMode: persona, ...fields, updatedAt: new Date() };
      const [saved] = await db
        .insert(outreachAssets)
        .values(row)
        .onConflictDoUpdate({ target: outreachAssets.id, set: { ...fields, updatedAt: row.updatedAt } })
        .returning();
      return toAsset(saved);
    },
    async addPublication(pub) {
      await ensure();
      const dup = await db
        .select({ id: publications.id })
        .from(publications)
        .where(and(eq(publications.brandId, pub.brandId), eq(publications.articleUrl, pub.articleUrl)))
        .limit(1);
      if (!dup.length) await insertPublication(pub);
    },
    async reset() {
      await ensure();
      await db.delete(outreachAssets);
      await db.delete(contacts);
      await db.delete(publications);
      await db.delete(brands);
      await seedAll();
    },
    async replacePublication(pub) {
      await ensure();
      await db.delete(contacts).where(eq(contacts.publicationId, pub.id));
      await db.delete(outreachAssets).where(eq(outreachAssets.publicationId, pub.id));
      const { id, createdAt, ...rest } = pubRow(pub);
      await db.update(publications).set(rest).where(eq(publications.id, id));
      void createdAt;
      await insertChildren(pub);
    },
  };
}

let instance: Store | undefined;
export function getStore(): Store {
  const url = process.env.DATABASE_URL;
  return (instance ??= url ? neonStore(url) : localStore());
}
