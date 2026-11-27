import { getStore } from "@/db/store";
import { freshness } from "@/lib/freshness";
import { PERSONAS, PERSONA_LABEL, type PersonaMode, type Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";

const WAVES: { title: string; blurb: string; routes: string[] }[] = [
  { title: "Wave 1: Editorial Updates", blurb: "Ask for a listing at the next refresh. Lowest effort, fastest to land.", routes: ["Editorial Update", "Expert Quote / Data"] },
  { title: "Wave 2: Review Sample Seeding", blurb: "Send units. Editors keep full control.", routes: ["Review Sample"] },
  { title: "Wave 3: Affiliate & Commercial Placements", blurb: "Join affiliate programmes or buy a labelled placement.", routes: ["Affiliate Program", "Sponsored Placement"] },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function section(p: Publication, persona: PersonaMode) {
  const a = p.assets[persona];
  const f = freshness(p);
  const rows = p.contacts.map((c) => `| ${c.fullName} | ${c.roleCategory} | ${c.email ?? "none public"} | ${c.verificationStatus} | ${c.provenanceUrl} |`);
  return [
    `### ${p.name} (${p.region}) — Impact ${impactScore(p)}`,
    `- Article: [${p.articleTitle}](${p.articleUrl})`,
    `- Status: ${p.outreachStatus}${p.brandMentioned ? " (brand already listed)" : ""}`,
    `- Freshness: ${f.label}`,
    `- Competitors cited: ${p.competitorsMentioned.join(", ") || "none recorded"}`,
    "",
    "| Contact | Role | Email | Verification | Source |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    ...(a
      ? [`**Subject:** ${a.pitchSubject}`, "", "```text", a.pitchBody, "```", "", "**Publication-shaped blurb**", "", a.publicationBlurb.split("\n").map((l) => `> ${l}`).join("\n"), ""]
      : ["_No draft for this persona._", ""]),
  ].join("\n");
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const persona: PersonaMode = PERSONAS.find((x) => x === q.get("persona")) ?? "branly_agency";
  const snap = await getStore().getSnapshot();
  const brand = snap.brands.find((b) => b.id === q.get("brandId")) ?? snap.brands[0];
  if (!brand) return new Response("No brand", { status: 404 });
  const pubs = snap.publications.filter((p) => p.brandId === brand.id).sort((a, b) => impactScore(b) - impactScore(a) || a.name.localeCompare(b.name));
  const open = pubs.filter((p) => !p.brandMentioned);

  const md = [
    `# ${brand.name} — Branly AI Outreach Playbook`,
    "",
    `Prepared for the ${PERSONA_LABEL[persona]} persona. ${pubs.length} cited publications, ${open.length} still missing ${brand.name}.`,
    "",
    "## Brand brief",
    `- Domain: ${brand.domain}`,
    `- Category: ${brand.category}`,
    `- Competitors: ${brand.competitors.join(", ")}`,
    "- Proof points:",
    ...brand.valueProps.map((v) => `  - ${v}`),
    "",
    ...(brand.visibility ? [`## Buyer question tracked`, `“${brand.visibility.question}” — ${brand.visibility.diagnosis}. Visibility ${brand.visibility.visibilityPct}% vs ${brand.visibility.leader} ${brand.visibility.leaderPct}% (demo figures).`, ""] : []),
    ...WAVES.flatMap((w) => {
      const list = pubs.filter((p) => w.routes.includes(p.routeType));
      return [`## ${w.title}`, `_${w.blurb}_`, "", ...(list.length ? list.map((p) => section(p, persona)) : ["No publications in this wave.", ""])];
    }),
    "---",
    "Contacts marked “Needs Manual LinkedIn” are unverified. No emails or phone numbers were invented.",
    "",
  ].join("\n");

  return new Response(md, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="${slug(brand.name)}-branly-outreach-playbook.md"` },
  });
}
