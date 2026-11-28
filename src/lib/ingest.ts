import { generateAsset } from "./copy";
import { PERSONAS, type Brand, type Publication, type Region, type RouteType } from "./types";
import { liSearch } from "@/db/seed";

export const IN_DOMAINS = ["gqindia.com", "livemint.com", "mensxp.com", "hindustantimes.com", "healthshots.com", "timesofindia.indiatimes.com", "indianexpress.com", "ndtv.com", "thehindu.com", "gadgets360.com", "91mobiles.com", "vogue.in", "elle.in", "graziamagazine.in"];
const KNOWN_NAMES: Record<string, string> = {
  "gqindia.com": "GQ India", "livemint.com": "Mint Lounge", "mensxp.com": "MensXP",
  "hindustantimes.com": "Hindustan Times Lifestyle", "runnersworld.com": "Runner's World",
  "gearpatrol.com": "Gear Patrol", "gadgets360.com": "Gadgets 360", "91mobiles.com": "91mobiles", "digit.in": "Digit", "vogue.in": "Vogue India", "elle.in": "Elle India", "graziamagazine.in": "Grazia India", "byrdie.com": "Byrdie", "allure.com": "Allure", "techradar.com": "TechRadar", "cnet.com": "CNET", "tomsguide.com": "Tom's Guide", "nytimes.com": "Wirecutter",
};

function diagnoseRoute(url: URL): RouteType {
  const p = url.pathname.toLowerCase();
  if (/review|tested|hands-on/.test(p)) return "Review Sample";
  if (/deal|buying-guide|coupon/.test(p)) return "Affiliate Program";
  if (/how-to|explainer|science|expert/.test(p)) return "Expert Quote / Data";
  return "Editorial Update";
}

const humanize = (slug: string) =>
  slug.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

/**
 * Creates a publication stub from a cited URL. Nothing is invented: contacts are
 * unresolved placeholders flagged "Needs Manual LinkedIn" and the anatomy is
 * explicitly marked as awaiting analysis.
 */
export function publicationFromUrl(rawUrl: string, brand: Brand): Publication | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
    if (!/^https?:$/.test(url.protocol)) return null;
  } catch {
    return null;
  }
  const domain = url.hostname.replace(/^www\./, "");
  const root = Object.keys(KNOWN_NAMES).find((d) => domain === d || domain.endsWith(`.${d}`)) ?? domain;
  const name = KNOWN_NAMES[root] ?? domain.split(".")[0].replace(/^\w/, (c) => c.toUpperCase());
  const region: Region = IN_DOMAINS.some((d) => domain.endsWith(d)) || domain.endsWith(".in") ? "IN" : "GLOBAL";
  const slug = url.pathname.split("/").filter(Boolean).pop() ?? domain;
  const id = `pub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const routeType = diagnoseRoute(url);
  const articleUrl = url.toString();
  const note = "Not yet resolved. Check the article byline and masthead manually; no contact details were invented.";

  const mk = (i: number, role: Publication["contacts"][number]["roleCategory"], label: string) => ({
    id: `${id}_c${i}`,
    publicationId: id,
    fullName: `Unresolved: ${label}`,
    roleCategory: role,
    jobTitle: label,
    email: null,
    linkedinUrl: liSearch(label, name),
    contactFormUrl: null,
    verificationStatus: "Needs Manual LinkedIn" as const,
    provenanceUrl: articleUrl,
    provenanceSnippet: note,
    confidenceScore: 10,
  });

  const pub: Publication = {
    id,
    brandId: brand.id,
    domain,
    name,
    region,
    articleTitle: humanize(slug),
    articleUrl,
    brandMentioned: false,
    competitorsMentioned: [],
    routeType,
    listingCriteria: ["Awaiting article analysis"],
    articleAnatomy: {
      wordCountAvg: 80,
      formatStyle: "Not yet analysed (assumed short prose blurb)",
      keyFields: [],
      affiliateNetwork: null,
      evidenceSnippet: "Awaiting analysis. Route was diagnosed heuristically from the URL path only.",
      sourceUrl: articleUrl,
    },
    outreachStatus: "Ready to Pitch",
    createdAt: new Date().toISOString(),
    contacts: [mk(1, "Author", "Article author"), mk(2, "Section Editor", "Section editor"), mk(3, "Affiliate / Partnerships", "Partnerships lead")],
    assets: {},
  };
  for (const persona of PERSONAS) {
    pub.assets[persona] = {
      id: `${id}_${persona}`,
      publicationId: id,
      personaMode: persona,
      ...generateAsset(brand, pub, persona, 0),
      updatedAt: pub.createdAt,
    };
  }
  return pub;
}

const PERSON = String.raw`[A-Z][\p{L}'’.-]+(?:[ \t]+[A-Z][\p{L}'’.-]+){1,3}`;
const BY = new RegExp(String.raw`(?:^|\n)[\s*_#>-]*(?:By|BY|Written by|Words by|Text by|Author:?)\s+\[?(${PERSON})((?:[ \t]*(?:,|&|and)[ \t]+\[?${PERSON})*)`, "gu");
const EDITED = new RegExp(String.raw`(?:^|\n)[\s*_#>-]*(?:Edited by|Editor:?|Reviewed by)\s+\[?(${PERSON})`, "u");
const NOT_A_PERSON = /^(staff|admin|team|editor|editorial|desk|contributor|guest|sponsored|brand|press|news)\b|\d/i;

export interface Bylines { authors: { name: string; evidence: string }[]; editor: { name: string; evidence: string } | null }

/**
 * Reads author and editor bylines straight from the page text already fetched (Jina markdown or flattened HTML).
 * No network call, no model. Handles "By A", "By A and B", "Author: A" (also injected from meta and JSON-LD) and "Edited by".
 */
export function extractBylines(text: string): Bylines {
  const head = text.slice(0, 5000);
  const seen = new Set<string>();
  const authors: Bylines["authors"] = [];
  for (const m of head.matchAll(BY)) {
    const names = [m[1], ...(m[2] ? m[2].split(/\s*(?:,|&|\band\b)\s*/u).map((x) => x.replace(/^\[/, "").trim()).filter(Boolean) : [])];
    for (const n of names) {
      if (NOT_A_PERSON.test(n) || seen.has(n.toLowerCase())) continue;
      seen.add(n.toLowerCase());
      authors.push({ name: n, evidence: m[0].replace(/[\[\]*_#>]/g, "").trim().slice(0, 160) });
    }
  }
  // Inline credit with a profile link, e.g. "CNN Underscored beauty editor [Sophie Shaw](https://…)".
  const inline = new RegExp(String.raw`\b(?:writer|editor|reporter|reviewer|contributor|journalist)[ \t]+\[(${PERSON})\]\(https?://`, "gu");
  for (const m of text.slice(0, 8000).matchAll(inline)) {
    const n = m[1].trim();
    if (NOT_A_PERSON.test(n) || seen.has(n.toLowerCase())) continue;
    seen.add(n.toLowerCase());
    authors.push({ name: n, evidence: m[0].replace(/[\[\]*_#>]/g, "").replace(/\(https?:\/\/$/, "").trim().slice(0, 160) });
  }
  // Profile link: the first link to an author/about/profile page whose text is a person's name, or a role whose URL slug is a two-word name.
  if (!authors.length) {
    const link = /\[([^\]\n]{2,40})\]\((https?:\/\/[^)\s]*\/(?:authors?|about|profiles?|people|staff|contributors?|team|bio)\/([a-z]+-[a-z]+)\/?)\)/giu;
    for (const m of text.slice(0, 40000).matchAll(link)) {
      const named = new RegExp(`^${PERSON}$`, "u").test(m[1].trim()) && !NOT_A_PERSON.test(m[1]);
      const name = named ? m[1].trim() : /\b(?:writer|editor|reporter|reviewer|contributor)\b/i.test(m[1]) ? m[3].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ") : "";
      if (!name || NOT_A_PERSON.test(name)) continue;
      authors.push({ name, evidence: `Profile page linked from the article: ${m[2]}`.slice(0, 160) });
      break;
    }
  }
  const e = head.match(EDITED);
  return { authors: authors.slice(0, 3), editor: e && !NOT_A_PERSON.test(e[1]) ? { name: e[1], evidence: e[0].replace(/[\[\]*_#>]/g, "").trim().slice(0, 160) } : null };
}
