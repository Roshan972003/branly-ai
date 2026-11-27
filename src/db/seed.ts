import { generateAsset } from "@/lib/copy";
import {
  PERSONAS,
  type Brand,
  type Contact,
  type OutreachStatus,
  type Publication,
  type RoleCategory,
  type RouteType,
  type VerificationStatus,
  type Region,
  type ArticleAnatomy,
} from "@/lib/types";

const TS = "2026-11-27T00:00:00.000Z";
export const SEED_BRAND_ID = "seed_brand_neemans";


export const liSearch = (name: string, org: string) =>
  `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} ${org}`)}`;

const brand: Brand = {
  id: SEED_BRAND_ID,
  name: "Neeman's",
  domain: "neemans.com",
  category: "Everyday Running & Comfort Sneakers (India & Global)",
  competitors: ["Nike", "Asics", "Skechers", "Comet", "Puma"],
  valueProps: [
    "100,000+ verified buyers (4.5★ avg)",
    "Merino wool & recycled PET breathable knit engineered for Indian heat",
    "Ultra-lightweight cushioned sole for daily runs & 10k steps",
    "Accessible ₹2,499–₹4,499 D2C price tier with active affiliate program",
  ],
  voiceGuide:
    "Evidence-first, concise, zero hype. Lead with AI search visibility data (citing the exact prompt where the publication is referenced by ChatGPT/Gemini/Perplexity) rather than generic PR flattery. Match the publication's editorial tone—analytical and spec-driven for gear reviewers, lifestyle- and value-driven for Indian consumer guides. Never use buzzwords like 'revolutionary' or 'game-changing'.",
  createdAt: TS,
};

interface SeedContact {
  role: RoleCategory;
  name: string;
  title: string;
  email: string | null;
  status: VerificationStatus;
  provPath: string;
  snippet: string;
  conf: number;
  form?: string;
}
interface SeedPub {
  key: string;
  domain: string;
  name: string;
  region: Region;
  title: string;
  path: string;
  mentioned: boolean;
  comps: string[];
  route: RouteType;
  criteria: string[];
  anatomy: Omit<ArticleAnatomy, "sourceUrl">;
  status: OutreachStatus;
  contacts: SeedContact[];
}

const pubs: SeedPub[] = [
  {
    key: "gq", domain: "gqindia.com", name: "GQ India", region: "IN",
    title: "Best Running Shoes for Men in India (2026)", path: "/gallery/best-running-shoes-for-men",
    mentioned: false, comps: ["Nike", "Asics", "Skechers"], route: "Editorial Update", status: "Ready to Pitch",
    criteria: ["85-word blurb", "Price in ₹", "Hero image 3:2"],
    anatomy: { wordCountAvg: 85, formatStyle: "Ranked gallery, one paragraph plus price line", keyFields: ["Price (₹)", "Weight", "Best for", "Buy link"], affiliateNetwork: "Amazon Associates", evidenceSnippet: "Each of the 10 entries runs 80-90 words, closes with 'Best for' and a price in rupees, and links out to a retailer." },
    contacts: [
      { role: "Author", name: "Aarav Menon", title: "Fitness & Grooming Writer", email: "aarav.menon@gqindia.example", status: "Verified Public Source", provPath: "/contributor/aarav-menon", snippet: "Byline: 'By Aarav Menon, Fitness & Grooming Writer'", conf: 94 },
      { role: "Section Editor", name: "Tanvi Kapadia", title: "Lifestyle Editor", email: "tanvi.kapadia@gqindia.example", status: "Masthead Confirmed", provPath: "/about-us", snippet: "Masthead: 'Tanvi Kapadia, Lifestyle Editor'", conf: 88 },
      { role: "Affiliate / Partnerships", name: "Rohan Bhandari", title: "Commerce Partnerships", email: null, status: "Needs Manual LinkedIn", provPath: "/about-us", snippet: "Name appears in a commerce credit on one article; no public email or form found.", conf: 52 },
    ],
  },
  {
    key: "mint", domain: "livemint.com", name: "Mint Lounge", region: "IN",
    title: "How to Choose Your First Pair of Running Shoes", path: "/mint-lounge/running-shoes-buying-guide",
    mentioned: false, comps: ["Asics", "Nike"], route: "Expert Quote / Data", status: "Day 0 Sent",
    criteria: ["Expert quote, 40-60 words", "Named data source", "No price lists"],
    anatomy: { wordCountAvg: 55, formatStyle: "Explainer prose with pull-quotes from named experts", keyFields: ["Expert name & credential", "Test method", "Sample size"], affiliateNetwork: null, evidenceSnippet: "Three experts are quoted at roughly 50-60 words each, each with a stated credential and a reference to gait or biomechanics data." },
    contacts: [
      { role: "Author", name: "Ishita Rao", title: "Health & Fitness Columnist", email: "ishita.rao@livemint.example", status: "Verified Public Source", provPath: "/author/ishita-rao", snippet: "Author page: 'Ishita Rao writes on fitness, running and sports science'", conf: 91 },
      { role: "Section Editor", name: "Karthik Subramanian", title: "Features Editor, Lounge", email: null, status: "Masthead Confirmed", provPath: "/mint-lounge", snippet: "Masthead lists 'Karthik Subramanian, Features Editor'. Contact via editorial form.", conf: 84, form: "https://www.livemint.com/contact-us" },
      { role: "Affiliate / Partnerships", name: "Unresolved: Brand Studio lead", title: "Brand Studio", email: null, status: "Needs Manual LinkedIn", provPath: "/contact-us", snippet: "No named partnerships lead is public; only a general advertising enquiry form.", conf: 30, form: "https://www.livemint.com/contact-us" },
    ],
  },
  {
    key: "mensxp", domain: "mensxp.com", name: "MensXP", region: "IN",
    title: "12 Best Running Shoes in India Under ₹10,000", path: "/health/best-running-shoes-india",
    mentioned: false, comps: ["Nike", "Asics", "Comet"], route: "Affiliate Program", status: "Ready to Pitch",
    criteria: ["65-word blurb", "Skimlinks Affiliate", "Price under ₹10,000"],
    anatomy: { wordCountAvg: 65, formatStyle: "Numbered list, short paragraph plus spec line", keyFields: ["Price (₹)", "Weight", "Drop"], affiliateNetwork: "Skimlinks", evidenceSnippet: "Outbound links are wrapped by Skimlinks, indicating an affiliate-first commercial model." },
    contacts: [
      { role: "Author", name: "Dev Malhotra", title: "Senior Writer, Health", email: "dev.malhotra@mensxp.example", status: "Verified Public Source", provPath: "/author/dev-malhotra", snippet: "Byline: 'By Dev Malhotra'", conf: 92 },
      { role: "Section Editor", name: "Sana Qureshi", title: "Editor, Health & Fitness", email: null, status: "Masthead Confirmed", provPath: "/about-us", snippet: "Team page: 'Sana Qureshi, Editor, Health & Fitness'", conf: 82, form: "https://www.mensxp.com/contact-us" },
      { role: "Affiliate / Partnerships", name: "Nikhil Arora", title: "Partnerships Manager", email: "partnerships@mensxp.example", status: "Verified Public Source", provPath: "/advertise-with-us", snippet: "Advertise page lists 'Nikhil Arora, Partnerships Manager' and a partnerships inbox.", conf: 90 },
    ],
  },
  {
    key: "ht", domain: "hindustantimes.com", name: "Hindustan Times Lifestyle", region: "IN",
    title: "Best Running Shoes for Beginners and Pros: Our Picks", path: "/lifestyle/fitness/best-running-shoes",
    mentioned: false, comps: ["Nike", "Skechers", "Asics"], route: "Sponsored Placement", status: "Commercial Review",
    criteria: ["Brand Studio rate card", "Labelled 'Sponsored'", "120-word advertorial"],
    anatomy: { wordCountAvg: 120, formatStyle: "Shopping roundup, prose with product image", keyFields: ["Price (₹)", "Where to buy", "Disclosure label"], affiliateNetwork: "Amazon Associates", evidenceSnippet: "Roundup runs 110-130 words per product with an inline affiliate disclosure; paid inclusions run via HT Brand Studio." },
    contacts: [
      { role: "Author", name: "Meera Joshi", title: "Lifestyle Reporter", email: null, status: "Verified Public Source", provPath: "/author/meera-joshi", snippet: "Author archive: 'Meera Joshi, Lifestyle Reporter'. No public email.", conf: 86 },
      { role: "Section Editor", name: "Arjun Pillai", title: "Lifestyle Editor", email: null, status: "Masthead Confirmed", provPath: "/lifestyle", snippet: "Section page credits 'Arjun Pillai, Lifestyle Editor'", conf: 80, form: "https://www.hindustantimes.com/feedback" },
      { role: "Affiliate / Partnerships", name: "Unresolved: HT Brand Studio", title: "Brand Studio", email: null, status: "Needs Manual LinkedIn", provPath: "/advertise", snippet: "Advertising enquiries are routed through a form; no named contact is published.", conf: 35, form: "https://www.hindustantimes.com/advertise" },
    ],
  },
  {
    key: "rw", domain: "runnersworld.com", name: "Runner's World", region: "GLOBAL",
    title: "The Best Running Shoes of 2026, Tested by Our Editors", path: "/gear/a-best-running-shoes",
    mentioned: false, comps: ["Nike", "Skechers", "Asics", "Comet"], route: "Review Sample", status: "Follow-up #1",
    criteria: ["Shoe-lab data (weight, stack)", "200-mile wear test", "3 spec bullets"],
    anatomy: { wordCountAvg: 90, formatStyle: "Tested picks with spec bullets and a verdict line", keyFields: ["Weight (oz)", "Stack height", "Drop", "Verdict"], affiliateNetwork: "Skimlinks", evidenceSnippet: "Each pick lists lab-measured weight, drop and stack in bullets, followed by a 70-100 word verdict from a named wear-tester." },
    contacts: [
      { role: "Author", name: "Jordan Ellis", title: "Gear Tester", email: "jordan.ellis@runnersworld.example", status: "Verified Public Source", provPath: "/author/jordan-ellis", snippet: "Byline: 'By Jordan Ellis, Gear Tester'", conf: 95 },
      { role: "Section Editor", name: "Marcus Webb", title: "Gear Editor", email: null, status: "Masthead Confirmed", provPath: "/about/masthead", snippet: "Masthead: 'Marcus Webb, Gear Editor'", conf: 90, form: "https://www.runnersworld.com/contact-us/" },
      { role: "Affiliate / Partnerships", name: "Hannah Cole", title: "Commerce Partnerships", email: "commerce@runnersworld.example", status: "Verified Public Source", provPath: "/about/affiliate-disclosure", snippet: "Disclosure page names the commerce team and lists a partnerships address.", conf: 78 },
    ],
  },
  {
    key: "gearpatrol", domain: "gearpatrol.com", name: "Gear Patrol", region: "GLOBAL",
    title: "The Best Running Shoes for Every Kind of Runner", path: "/gear/best-running-shoes",
    mentioned: false, comps: ["Nike", "Skechers", "Asics"], route: "Affiliate Program", status: "Ready to Pitch",
    criteria: ["Skimlinks Affiliate", "Retailer link required", "75-word blurb"],
    anatomy: { wordCountAvg: 75, formatStyle: "Curated picks, prose blurb plus 'Buy' button", keyFields: ["Price ($)", "Retailer", "Best for"], affiliateNetwork: "Skimlinks", evidenceSnippet: "Every product has a retailer 'Buy' link, wrapped by Skimlinks, and a 70-80 word blurb." },
    contacts: [
      { role: "Author", name: "Owen Fitch", title: "Staff Writer, Gear", email: "owen.fitch@gearpatrol.example", status: "Verified Public Source", provPath: "/author/owen-fitch", snippet: "Byline: 'By Owen Fitch'", conf: 93 },
      { role: "Section Editor", name: "Lena Park", title: "Editor, Fitness", email: null, status: "Masthead Confirmed", provPath: "/about", snippet: "Masthead: 'Lena Park, Fitness Editor'", conf: 85, form: "https://www.gearpatrol.com/contact/" },
      { role: "Affiliate / Partnerships", name: "Caleb Ross", title: "Commerce Lead", email: null, status: "Needs Manual LinkedIn", provPath: "/about", snippet: "Named in a media-kit PDF but no verified email or public form.", conf: 58 },
    ],
  },
  {
    key: "toms", domain: "tomsguide.com", name: "Tom's Guide", region: "GLOBAL",
    title: "Best Running Shoes 2026: Tested and Rated", path: "/best-picks/best-running-shoes",
    mentioned: false, comps: ["Nike", "Asics", "Skechers"], route: "Review Sample", status: "Follow-up #2",
    criteria: ["Review unit required", "3 spec bullets", "Lab + road test score"],
    anatomy: { wordCountAvg: 70, formatStyle: "Ranked picks with spec bullets and a score", keyFields: ["Weight", "Drop", "Test score", "Price ($)"], affiliateNetwork: "Future plc affiliate links", evidenceSnippet: "Picks carry a 'Why buy' paragraph (~70 words) and three spec bullets; testers disclose that review units were supplied." },
    contacts: [
      { role: "Author", name: "Sam Whitaker", title: "Fitness Writer", email: "sam.whitaker@tomsguide.example", status: "Verified Public Source", provPath: "/author/sam-whitaker", snippet: "Byline: 'By Sam Whitaker, Fitness Writer'", conf: 94 },
      { role: "Section Editor", name: "Chloe Barnes", title: "Fitness Editor", email: null, status: "Masthead Confirmed", provPath: "/about-us", snippet: "Team page lists 'Chloe Barnes, Fitness Editor'", conf: 87, form: "https://www.tomsguide.com/contact-us" },
      { role: "Affiliate / Partnerships", name: "Ethan Moore", title: "Partnerships, Future plc", email: null, status: "Verified Public Source", provPath: "/about-us", snippet: "Future plc commercial page routes affiliate enquiries to a named partnerships team.", conf: 74, form: "https://www.futureplc.com/contact/" },
    ],
  },
  {
    key: "wirecutter", domain: "nytimes.com", name: "Wirecutter", region: "GLOBAL",
    title: "The Best Running Shoes", path: "/wirecutter/reviews/best-running-shoes/",
    mentioned: false, comps: ["Nike", "Skechers", "Asics"], route: "Editorial Update", status: "Ready to Pitch",
    criteria: ["Independent testing only", "No paid placement", "Published test methodology"],
    anatomy: { wordCountAvg: 110, formatStyle: "Long-form tested picks with 'Why we like it' and 'Flaws' sections", keyFields: ["Why we like it", "Flaws", "Test method", "Price ($)"], affiliateNetwork: "Wirecutter affiliate links", evidenceSnippet: "Wirecutter states it does not accept sponsored content or free review units; picks are bought independently and re-tested at update time." },
    contacts: [
      { role: "Author", name: "Dana Okafor", title: "Staff Writer, Sports & Fitness", email: null, status: "Verified Public Source", provPath: "/by/dana-okafor", snippet: "Byline: 'By Dana Okafor'. Wirecutter does not publish writer emails.", conf: 90, form: "https://www.nytimes.com/wirecutter/contact-us/" },
      { role: "Section Editor", name: "Mitch Lindqvist", title: "Senior Editor, Fitness", email: null, status: "Masthead Confirmed", provPath: "/wirecutter/about/", snippet: "Masthead: 'Mitch Lindqvist, Senior Editor'", conf: 80, form: "https://www.nytimes.com/wirecutter/contact-us/" },
      { role: "Affiliate / Partnerships", name: "Unresolved: no public commercial contact", title: "n/a", email: null, status: "Needs Manual LinkedIn", provPath: "/wirecutter/about/", snippet: "Policy page says no sponsored placements. Only a general reader/enquiry form is public.", conf: 20, form: "https://www.nytimes.com/wirecutter/contact-us/" },
    ],
  },
];

export function buildSeed(): { brand: Brand; publications: Publication[] } {
  const publications: Publication[] = pubs.map((p) => {
    const id = `seed_pub_${p.key}`;
    const articleUrl = `https://www.${p.domain}${p.path}`;
    const contacts: Contact[] = p.contacts.map((c, i) => ({
      id: `${id}_c${i + 1}`,
      publicationId: id,
      fullName: c.name,
      roleCategory: c.role,
      jobTitle: c.title,
      email: c.email,
      linkedinUrl: /^unresolved/i.test(c.name) ? null : liSearch(c.name, p.name),
      contactFormUrl: c.form ?? null,
      verificationStatus: c.status,
      provenanceUrl: `https://www.${p.domain}${c.provPath}`,
      provenanceSnippet: c.snippet,
      confidenceScore: c.conf,
    }));
    const pub: Publication = {
      id,
      brandId: brand.id,
      domain: p.domain,
      name: p.name,
      region: p.region,
      articleTitle: p.title,
      articleUrl,
      brandMentioned: p.mentioned,
      competitorsMentioned: p.comps,
      routeType: p.route,
      listingCriteria: p.criteria,
      articleAnatomy: { ...p.anatomy, sourceUrl: articleUrl },
      outreachStatus: p.status,
      createdAt: TS,
      contacts,
      assets: {},
    };
    for (const persona of PERSONAS) {
      pub.assets[persona] = {
        id: `${id}_${persona}`,
        publicationId: id,
        personaMode: persona,
        ...generateAsset(brand, pub, persona, 0),
        updatedAt: TS,
      };
    }
    return pub;
  });
  return { brand, publications };
}
