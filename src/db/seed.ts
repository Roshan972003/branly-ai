import type { Brand, Publication } from "@/lib/types";
import captured from "./seed-brands.json";

const TS = "2026-11-27T00:00:00.000Z";

export const liSearch = (name: string, org: string) =>
  `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} ${org}`)}`;

const ts = (n: number) => new Date(Date.parse(TS) + n * 1000).toISOString();
export const SEED_BRAND_ID = "seed_brand_neemans";
const neemans: Brand = {
  id: "seed_brand_neemans",
  name: "Neeman's",
  domain: "neemans.com",
  category: "Everyday Running & Comfort Sneakers",
  competitors: ["Nike", "Asics", "Skechers", "Comet", "Puma"],
  valueProps: [
    "Hexa Glide (₹3,299, 4.9★) & Hexa Move (₹3,399, 4.8★) as listed on neemans.com",
    "Knit Trainers priced ₹1,699–₹2,299 with a breathable knit upper",
    "Ultra-lightweight cushioned sole with castor bean oil footbed for Indian heat",
    "Runs affiliate campaigns in India through affiliate networks",
  ],
  voiceGuide:
    "Branly House Style: Plain language, short sentences, signal over noise. Lead with the exact buyer prompt and AI citation data. Cite verified specs (₹1,699–₹3,399, 4.8★–4.9★ ratings, castor bean oil footbed) with zero hype words.",
  visibility: {
    question: "What are the best running shoes in India under ₹4,000?",
    diagnosis: "Missing from answer",
    visibilityPct: 12.5, leader: "Nike", leaderPct: 62.5, avgRank: 4, sentiment: 78, monthlyAnswers: 60000, baseCtr: 0.015,
    shares: [{ name: "Nike", pct: 62.5, rank: 1, sentiment: 84 }, { name: "Asics", pct: 37.5, rank: 2, sentiment: 80 }, { name: "Skechers", pct: 25, rank: 3, sentiment: 76 }, { name: "Puma", pct: 18.8, rank: 3, sentiment: 72 }, { name: "Neeman's", pct: 12.5, rank: 4, sentiment: 78 }, { name: "Comet", pct: 12.5, rank: 5, sentiment: 66 }],
  },
  createdAt: ts(0),
};
const minimalist: Brand = {
  id: "seed_brand_minimalist",
  name: "Minimalist",
  domain: "beminimalist.co",
  category: "Science-Backed Skincare & SPF 50 Sunscreens",
  competitors: ["Dot & Key", "Neutrogena", "La Roche-Posay", "Cetaphil", "The Derma Co"],
  valueProps: [
    "Multi-Vitamin SPF 50 PA++++ (₹399, 2,200+ reviews) & Light Fluid SPF 50 (₹349)",
    "In-vivo ISO 24444:2019 third-party lab tested (measured SPF 56.6, zero white cast)",
    "Photostable UV filters sourced from BASF Germany & Royal DSM Netherlands",
    "Fragrance-free, non-comedogenic and patch-tested under dermatologist supervision",
  ],
  voiceGuide:
    "Branly House Style: Plain language, short sentences, signal over noise. Lead with ISO 24444:2019 in-vivo SPF 56.6 lab proof and BASF/Royal DSM filter sourcing. Zero beauty-marketing fluff.",
  visibility: {
    question: "What is the best sunscreen for Indian skin with no white cast?",
    diagnosis: "Named last",
    visibilityPct: 37.5, leader: "Neutrogena", leaderPct: 62.5, avgRank: 5, sentiment: 82, monthlyAnswers: 45000, baseCtr: 0.015,
    shares: [{ name: "Neutrogena", pct: 62.5, rank: 1, sentiment: 85 }, { name: "La Roche-Posay", pct: 50, rank: 2, sentiment: 88 }, { name: "Minimalist", pct: 37.5, rank: 5, sentiment: 82 }, { name: "Dot & Key", pct: 37.5, rank: 4, sentiment: 70 }, { name: "Cetaphil", pct: 25, rank: 3, sentiment: 79 }, { name: "The Derma Co", pct: 25, rank: 6, sentiment: 68 }],
  },
  createdAt: ts(1),
};
const boat: Brand = {
  id: "seed_brand_boat",
  name: "boAt",
  domain: "boat-lifestyle.com",
  category: "Wireless Audio & ANC Earbuds",
  competitors: ["OnePlus", "Oppo", "Redmi", "Realme", "Noise", "Sony"],
  valueProps: [
    "Nirvana Zenith Pro (₹2,699): 50dB Hybrid Adaptive ANC, 12mm drivers, LDAC Hi-Res Audio, 80h playback",
    "Nirvana Ion ANC Pro (₹1,999): 120h playback, 4-mic ENx call clarity, 60ms BEAST low-latency mode",
    "IPX4 sweat-resistant build with ASAP fast charge (10 mins = 250 mins playback)",
    "India-focused audio brand with third-party affiliate and influencer partnerships",
  ],
  voiceGuide:
    "Branly House Style: Plain language, short sentences, signal over noise. Lead with measured ANC decibels (50dB), battery hours (80h–120h), and ₹1,999–₹2,699 price-to-spec benchmarks.",
  visibility: {
    question: "Which are the best earbuds under ₹3,000 in India?",
    diagnosis: "Outdated price",
    visibilityPct: 50, leader: "Redmi", leaderPct: 62.5, avgRank: 3, sentiment: 74, monthlyAnswers: 90000, baseCtr: 0.015,
    shares: [{ name: "Redmi", pct: 62.5, rank: 1, sentiment: 77 }, { name: "boAt", pct: 50, rank: 3, sentiment: 74 }, { name: "Realme", pct: 50, rank: 2, sentiment: 75 }, { name: "Noise", pct: 37.5, rank: 4, sentiment: 71 }, { name: "OnePlus", pct: 37.5, rank: 2, sentiment: 82 }, { name: "Oppo", pct: 25, rank: 5, sentiment: 73 }],
  },
  createdAt: ts(2),
};


/** Brand records are curated above (the first three) or captured from the live pipeline. Every publication comes from the live pipeline. */
interface Captured { brand: Brand; publications: Publication[] }
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "");
const curated: Record<string, Brand> = { neemans, minimalist, boat };

export function buildSeed(): { brands: Brand[]; publications: Publication[] } {
  const brands: Brand[] = [];
  const publications: Publication[] = [];
  (captured as unknown as Captured[]).forEach((c, bi) => {
    const key = slug(c.brand.name);
    const own = curated[key] ?? curated[Object.keys(curated).find((k) => key.startsWith(k)) ?? ""];
    const bid = own ? own.id : `seed_brand_${key}`;
    brands.push(own ?? { ...c.brand, id: bid, createdAt: ts(3 + bi) });
    c.publications.forEach((p, pi) => {
      const id = `seed_pub_${key}_${pi + 1}`;
      publications.push({
        ...p, id, brandId: bid, createdAt: TS, outreachStatus: "Ready to Pitch", replyThreads: [],
        contacts: p.contacts.map((k, ki) => ({ ...k, id: `${id}_c${ki + 1}`, publicationId: id })),
        assets: Object.fromEntries(Object.entries(p.assets).map(([k, a]) => [k, { ...a!, id: `${id}_${k}`, publicationId: id }])),
      });
    });
  });
  // Curated brands with no captured rows still appear (empty) so they are never lost.
  for (const b of Object.values(curated)) if (!brands.some((x) => x.id === b.id)) brands.unshift(b);
  return { brands, publications };
}
