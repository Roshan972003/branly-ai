import { generateAsset } from "@/lib/copy";
import captured from "./seed-brands.json";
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
    "Hexa Glide (₹3,299, 4.9★) & Hexa Move (₹3,399, 4.8★) rated across verified Indian runners",
    "Knit Trainers (₹1,699–₹2,299): Woolmark-certified Australian Merino wool & recycled PET breathable knit",
    "Ultra-lightweight cushioned sole with castor bean oil footbed for Indian heat",
    "Active D2C affiliate program & review seeding across Indian and global lifestyle media",
  ],
  voiceGuide:
    "Branly House Style: Plain language, short sentences, signal over noise. Lead with the exact buyer prompt and AI citation data. Cite verified specs (₹1,699–₹3,399, 4.8★ rating, Woolmark Merino knit) with zero hype words.",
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
    "Fragrance-free, non-comedogenic, dermatologist patch-tested for humid Indian weather",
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
    "Nirvana Ion ANC Pro (₹1,999): 120h playback, 6-mic AI ENx call clarity, 60ms BEAST low-latency mode",
    "IPX4 sweat-resistant build with ASAP fast charge (10 mins = 250 mins playback)",
    "Active affiliate & review unit seeding program across Indian and global tech media",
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

const neemansPubs: SeedPub[] = [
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


const U = (role: RoleCategory, label: string, form?: string): SeedContact => ({
  role, name: `Unresolved: ${label}`, title: label, email: null, status: "Needs Manual LinkedIn", provPath: "/",
  snippet: "No public contact verified yet. Run “Force live re-analysis” on this URL or check the byline and masthead manually; nothing was invented.", conf: 10, form,
});
const desk = (): SeedContact[] => [U("Author", "Article author"), U("Section Editor", "Section editor"), U("Affiliate / Partnerships", "Partnerships lead")];
const mk = (key: string, domain: string, name: string, region: Region, title: string, path: string, comps: string[], route: RouteType, criteria: string[], anatomy: SeedPub["anatomy"], contacts: SeedContact[] = desk(), mentioned = false, status: OutreachStatus = "Ready to Pitch"): SeedPub =>
  ({ key, domain, name, region, title, path, mentioned, comps, route, status, criteria, anatomy, contacts });

const minimalistPubs: SeedPub[] = [
  mk("vogue", "vogue.in", "Vogue India", "IN", "Best Sunscreens for Indian Skin, Tested and Ranked", "/beauty/best-sunscreens-for-indian-skin", ["Neutrogena", "La Roche-Posay", "Dot & Key"], "Editorial Update", ["60-word entry", "SPF & PA rating stated", "Texture and white-cast note"],
    { wordCountAvg: 60, formatStyle: "Edited roundup, one short paragraph per product with price in ₹", keyFields: ["SPF / PA", "Texture", "White cast", "Price (₹)"], affiliateNetwork: "Amazon Associates", evidenceSnippet: "Illustrative seed entry: roundup format assumed from the category. Re-run live analysis to replace this with the real page." }),
  mk("elle", "elle.in", "Elle India", "IN", "The Best Sunscreens for Humid Weather", "/beauty/best-sunscreens-for-humid-weather", ["Cetaphil", "La Roche-Posay", "The Derma Co"], "Review Sample", ["Sample sent before testing", "Editor wear-test notes", "Price in ₹"],
    { wordCountAvg: 70, formatStyle: "Editor-tested picks with a verdict line", keyFields: ["Wear-test verdict", "Skin type", "Price (₹)"], affiliateNetwork: null, evidenceSnippet: "Illustrative seed entry: sample-based review format assumed. Re-run live analysis to confirm." }),
  mk("grazia", "graziamagazine.in", "Grazia India", "IN", "SPF 50 Sunscreens That Do Not Leave a White Cast", "/beauty/spf-50-sunscreens-no-white-cast", ["Dot & Key", "The Derma Co", "Neutrogena"], "Expert Quote / Data", ["Dermatologist quote, 40-60 words", "Named test method", "No price lists"],
    { wordCountAvg: 55, formatStyle: "Explainer prose with a dermatologist pull-quote", keyFields: ["Expert name & credential", "Test method", "Filter type"], affiliateNetwork: null, evidenceSnippet: "Illustrative seed entry: expert-quote format assumed. Re-run live analysis to confirm." }),
  mk("byrdie", "byrdie.com", "Byrdie", "GLOBAL", "The Best Sunscreens for Face, Tested by Editors", "/best-face-sunscreens/", ["Neutrogena", "La Roche-Posay", "Cetaphil"], "Review Sample", ["Editor-tested over 2+ weeks", "SPF / PA and filter type", "Pros and cons"],
    { wordCountAvg: 90, formatStyle: "Tested picks with spec bullets and a verdict", keyFields: ["SPF", "Filter type", "Texture", "Price ($)"], affiliateNetwork: "Dotdash Meredith affiliate links", evidenceSnippet: "Illustrative seed entry: tested-picks format assumed. Re-run live analysis to confirm." }),
  mk("allure", "allure.com", "Allure", "GLOBAL", "Best Sunscreens, According to Dermatologists and Editors", "/gallery/best-sunscreens", ["Neutrogena", "La Roche-Posay", "Cetaphil"], "Expert Quote / Data", ["Dermatologist quote", "Filter chemistry named", "Lab or clinical data"],
    { wordCountAvg: 80, formatStyle: "Gallery with expert quotes and product notes", keyFields: ["Expert quote", "Filter type", "Price ($)"], affiliateNetwork: "Condé Nast affiliate links", evidenceSnippet: "Illustrative seed entry: gallery format assumed. Re-run live analysis to confirm." }),
  mk("wirecutter", "nytimes.com", "Wirecutter", "GLOBAL", "The Best Sunscreens", "/wirecutter/reviews/best-sunscreens/", ["Neutrogena", "La Roche-Posay", "Cetaphil"], "Editorial Update", ["Independent testing only", "No paid placement", "Published test methodology"],
    { wordCountAvg: 110, formatStyle: "Long-form tested picks with 'Why we like it' and 'Flaws'", keyFields: ["Why we like it", "Flaws", "Test method", "Price ($)"], affiliateNetwork: "Wirecutter affiliate links", evidenceSnippet: "Wirecutter's published policy is independent testing with no sponsored placements; availability of Indian brands in a US-market guide is uncertain." },
    [U("Author", "Article author", "https://www.nytimes.com/wirecutter/contact-us/"), U("Section Editor", "Section editor", "https://www.nytimes.com/wirecutter/contact-us/"), U("Affiliate / Partnerships", "No public commercial contact", "https://www.nytimes.com/wirecutter/contact-us/")]),
];

const boatPubs: SeedPub[] = [
  mk("gadgets360", "gadgets360.com", "Gadgets 360", "IN", "Best Earbuds Under Rs 3,000 in India: Oppo Enco Buds 3 Pro+, Redmi Buds 6 and More", "/audio/features/best-earbuds-under-rs-3000-in-india", ["Oppo", "Redmi"], "Affiliate Program", ["Price under ₹3,000", "Tested by Gadgets 360 reviewers", "Affiliate links on each pick"],
    { wordCountAvg: 80, formatStyle: "Ranked list of earbuds with a short verdict per product", keyFields: ["Price (₹)", "Battery life", "ANC", "Verdict"], affiliateNetwork: "Affiliate links (network not confirmed)", evidenceSnippet: "Live benchmark: article title as published. Byline and editor credit as supplied for this demo; confirm both and the exact URL on the live page." },
    [
      { role: "Author", name: "Sucharita Ganguly", title: "Author (byline)", email: null, status: "Verified Public Source", provPath: "/audio/features/best-earbuds-under-rs-3000-in-india", snippet: "Byline on the cited article: Sucharita Ganguly. No public email listed.", conf: 90 },
      { role: "Section Editor", name: "David Delima", title: "Editor (article credit)", email: null, status: "Verified Public Source", provPath: "/audio/features/best-earbuds-under-rs-3000-in-india", snippet: "Editor credit on the cited article: David Delima. No public email listed.", conf: 85 },
      U("Affiliate / Partnerships", "Partnerships lead"),
    ], true, "Listed"),
  mk("digit", "digit.in", "Digit", "IN", "Best Wireless Earbuds Under Rs 3,000 in India", "/features/audio/best-earbuds-under-3000", ["Noise", "Realme", "OnePlus"], "Review Sample", ["Review unit supplied", "Battery and ANC measured", "Price in ₹"],
    { wordCountAvg: 75, formatStyle: "Tested picks with spec bullets and a verdict", keyFields: ["Battery life", "ANC", "Latency", "Price (₹)"], affiliateNetwork: null, evidenceSnippet: "Illustrative seed entry: tested-picks format assumed. Re-run live analysis to confirm." }),
  mk("91mobiles", "91mobiles.com", "91mobiles", "IN", "Best TWS Earbuds Under Rs 3,000 in India", "/hub/best-tws-earbuds-under-3000/", ["Realme", "Redmi", "Noise", "OnePlus"], "Affiliate Program", ["Price under ₹3,000", "Spec table", "Affiliate buy links"],
    { wordCountAvg: 60, formatStyle: "Spec-table roundup with buy links", keyFields: ["Price (₹)", "Battery", "ANC", "Buy link"], affiliateNetwork: "Affiliate links (network not confirmed)", evidenceSnippet: "Illustrative seed entry: spec-table roundup assumed. Re-run live analysis to confirm." }),
  mk("techradar", "techradar.com", "TechRadar", "GLOBAL", "Best Budget Wireless Earbuds 2026", "/audio/earbuds-and-airpods/best-budget-wireless-earbuds", ["Sony", "OnePlus", "Oppo"], "Review Sample", ["Review unit required", "Lab and real-world tests", "Spec bullets"],
    { wordCountAvg: 85, formatStyle: "Tested picks with spec bullets and a verdict", keyFields: ["Price", "Battery", "ANC", "Verdict"], affiliateNetwork: "Future plc affiliate links", evidenceSnippet: "Illustrative seed entry: tested-picks format assumed. Re-run live analysis to confirm." }),
  mk("toms", "tomsguide.com", "Tom's Guide", "GLOBAL", "Best Cheap Wireless Earbuds 2026: Tested and Rated", "/best-picks/best-cheap-wireless-earbuds", ["Sony", "OnePlus", "Realme"], "Review Sample", ["Review unit required", "3 spec bullets", "Lab + real-world score"],
    { wordCountAvg: 70, formatStyle: "Ranked picks with spec bullets and a score", keyFields: ["Battery", "ANC", "Test score", "Price ($)"], affiliateNetwork: "Future plc affiliate links", evidenceSnippet: "Illustrative seed entry: ranked-picks format assumed. Re-run live analysis to confirm." }),
  mk("cnet", "cnet.com", "CNET", "GLOBAL", "Best Noise-Canceling Earbuds for 2026", "/tech/mobile/best-noise-canceling-earbuds/", ["Sony", "OnePlus"], "Editorial Update", ["Editor-tested", "ANC and call quality notes", "Price in $"],
    { wordCountAvg: 80, formatStyle: "Editor picks with short verdict and price", keyFields: ["ANC", "Call quality", "Battery", "Price ($)"], affiliateNetwork: "Affiliate links (network not confirmed)", evidenceSnippet: "Illustrative seed entry: editor-picks format assumed. Re-run live analysis to confirm." }),
];

const sets: [Brand, SeedPub[]][] = [[neemans, neemansPubs], [minimalist, minimalistPubs], [boat, boatPubs]];

/** Seven more brands captured from the live pipeline (real article URLs, analysed pages). See seed-brands.json. */
interface Captured { brand: Brand; publications: Publication[] }
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "");
function capturedBrands(): { brands: Brand[]; publications: Publication[] } {
  const brands: Brand[] = [];
  const publications: Publication[] = [];
  (captured as unknown as Captured[]).forEach((c, bi) => {
    const bid = `seed_brand_${slug(c.brand.name)}`;
    brands.push({ ...c.brand, id: bid, createdAt: ts(3 + bi) });
    c.publications.forEach((p, pi) => {
      const id = `seed_pub_${slug(c.brand.name)}_${pi + 1}`;
      publications.push({
        ...p, id, brandId: bid, createdAt: TS, outreachStatus: "Ready to Pitch", replyThreads: [],
        contacts: p.contacts.map((k, ki) => ({ ...k, id: `${id}_c${ki + 1}`, publicationId: id })),
        assets: Object.fromEntries(Object.entries(p.assets).map(([k, a]) => [k, { ...a!, id: `${id}_${k}`, publicationId: id }])),
      });
    });
  });
  return { brands, publications };
}

export function buildSeed(): { brands: Brand[]; publications: Publication[] } {
  const publications: Publication[] = sets.flatMap(([brand, list]) => list.map((p, idx) => {
    const id = `seed_pub_${brand.id.replace("seed_brand_", "")}_${p.key}`;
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
      articleAnatomy: { ...p.anatomy, sourceUrl: articleUrl, publishedAt: new Date(Date.parse(TS) - [35, 130, 60, 210, 15, 100, 80, 45][idx % 8] * 86_400_000).toISOString().slice(0, 10), ...(p.status !== "Ready to Pitch" ? { statusChangedAt: new Date(Date.now() - ({ "Day 0 Sent": 5, "Follow-up #1": 6, "Follow-up #2": 8, "Commercial Review": 3, Listed: 12 } as Record<string, number>)[p.status] * 86_400_000).toISOString() } : {}) },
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
  }));
  const extra = capturedBrands();
  return { brands: [...sets.map(([b]) => b), ...extra.brands], publications: [...publications, ...extra.publications] };
}
