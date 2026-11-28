import { getStore } from "@/db/store";
import { freshness } from "@/lib/freshness";
import { PERSONAS, PERSONA_LABEL, type Brand, type PersonaMode, type Publication } from "@/lib/types";
import { impactScore } from "@/lib/utils";
import { priority, ROUTE_LABEL } from "@/lib/plain";

const WAVES: { title: string; blurb: string; routes: string[] }[] = [
  { title: "Wave 1: Editorial Updates", blurb: "Ask for a listing at the next refresh. Lowest effort, fastest to land.", routes: ["Editorial Update", "Expert Quote / Data"] },
  { title: "Wave 2: Review Sample Seeding", blurb: "Send units. Editors keep full control.", routes: ["Review Sample"] },
  { title: "Wave 3: Affiliate & Commercial Placements", blurb: "Join affiliate programmes or buy a labelled placement.", routes: ["Affiliate Program", "Sponsored Placement"] },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ───────────────────────────── Markdown ───────────────────────────── */

function mdSection(p: Publication, persona: PersonaMode) {
  const a = p.assets[persona];
  const f = freshness(p);
  const rows = p.contacts.map((c) => `| ${c.fullName} | ${c.roleCategory} | ${c.email ?? "none public"} | ${c.verificationStatus} | ${c.provenanceUrl} |`);
  return [
    `### ${p.name} (${p.region}) — ${priority(p).label} priority (${impactScore(p)})`,
    `- Article: [${p.articleTitle}](${p.articleUrl})`,
    `- Plan: ${ROUTE_LABEL[p.routeType]}`,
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

function toMarkdown(brand: Brand, pubs: Publication[], persona: PersonaMode) {
  const open = pubs.filter((p) => !p.brandMentioned);
  return [
    `# ${brand.name} — Outreach Playbook`,
    "",
    `Prepared for the ${PERSONA_LABEL[persona]} persona. ${pubs.length} cited articles, ${open.length} still missing ${brand.name}.`,
    "",
    "## Brand brief",
    `- Domain: ${brand.domain}`,
    `- Category: ${brand.category}`,
    `- Competitors: ${brand.competitors.join(", ")}`,
    "- Proof points:",
    ...brand.valueProps.map((v) => `  - ${v}`),
    "",
    ...(brand.visibility ? ["## Buyer question tracked", `“${brand.visibility.question}” — ${brand.visibility.diagnosis}. Visibility ${brand.visibility.visibilityPct}% vs ${brand.visibility.leader} ${brand.visibility.leaderPct}% (demo figures).`, ""] : []),
    ...WAVES.flatMap((w) => {
      const list = pubs.filter((p) => w.routes.includes(p.routeType));
      return [`## ${w.title}`, `_${w.blurb}_`, "", ...(list.length ? list.map((p) => mdSection(p, persona)) : ["No articles in this wave.", ""])];
    }),
    "---",
    "Contacts marked “Likely Address (Unverified)” come from a pattern match or a third-party page, so check them before sending. Contacts marked “Needs Manual LinkedIn” have no public source. No emails or phone numbers were invented.",
    "",
  ].join("\n");
}

/* ─────────────────────────────── HTML ─────────────────────────────── */

const CSS = `
:root{--ink:#0f172a;--mute:#566074;--line:#e2e8f0;--bg:#f7f7f5;--card:#fff;--brand:#4338ca;--ok:#047857;--warn:#b45309}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:40px 24px 80px}
header.cover{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:32px;margin-bottom:24px}
.eyebrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--brand);font-weight:700}
h1{font-size:32px;margin:6px 0 4px;letter-spacing:-.02em}h2{font-size:20px;margin:36px 0 4px;letter-spacing:-.01em}h3{font-size:16px;margin:0}
.sub{color:var(--mute);margin:0}.stats{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}
.stat{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 16px}.stat b{display:block;font-size:24px;font-variant-numeric:tabular-nums}.stat span{font-size:12px;color:var(--mute)}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin:14px 0;break-inside:avoid}
.card .meta{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:13px;color:var(--mute);margin:6px 0 12px}
.pill{display:inline-block;border-radius:999px;padding:1px 10px;font-size:12px;font-weight:600;background:#eef2ff;color:var(--brand)}.pill.high{background:#d1fae5;color:var(--ok)}.pill.med{background:#fef3c7;color:var(--warn)}
table{width:100%;border-collapse:collapse;font-size:13px;margin:10px 0}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mute);font-weight:600;font-size:12px}
.mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}pre.pitch{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:14px;font:14px/1.55 Inter,system-ui,sans-serif;margin:8px 0}
blockquote{margin:8px 0;padding:8px 14px;border-left:3px solid var(--brand);background:var(--bg);color:var(--mute);white-space:pre-wrap}
ul.props{margin:6px 0 0;padding-left:20px}a{color:var(--brand)}.foot{margin-top:40px;color:var(--mute);font-size:12px}
.bar{position:sticky;top:0;background:var(--card);border-bottom:1px solid var(--line);padding:10px 24px;display:flex;justify-content:space-between;align-items:center;z-index:5}
.bar button{background:var(--brand);color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
@media print{.bar{display:none}body{background:#fff}.wrap{padding:0}.card{border-color:#ccc}h2{break-after:avoid}}
`;

function htmlCard(p: Publication, persona: PersonaMode) {
  const a = p.assets[persona];
  const pr = priority(p);
  const f = freshness(p);
  const rows = p.contacts
    .map((c) => `<tr><td><b>${esc(c.fullName.replace(/^Unresolved:\s*/i, "Not found yet: "))}</b></td><td>${esc(c.roleCategory)}</td><td class="mono">${esc(c.email ?? "none public")}</td><td>${esc(c.verificationStatus)}</td><td><a href="${esc(c.provenanceUrl)}">source</a></td></tr>`)
    .join("");
  return `<section class="card">
  <h3>${esc(p.name)} <span class="sub">· ${esc(p.region === "IN" ? "India" : "International")}</span></h3>
  <div class="meta"><span class="pill ${pr.label === "High" ? "high" : pr.label === "Medium" ? "med" : ""}">${pr.label} priority (${pr.score})</span><span>Plan: <b>${esc(ROUTE_LABEL[p.routeType])}</b></span><span>Status: ${esc(p.outreachStatus)}${p.brandMentioned ? " (already listed)" : ""}</span><span>${esc(f.label)}</span></div>
  <p style="margin:0 0 6px"><a href="${esc(p.articleUrl)}">${esc(p.articleTitle)}</a><br><span class="sub">Rivals cited: ${esc(p.competitorsMentioned.join(", ") || "none recorded")}</span></p>
  <table><thead><tr><th>Contact</th><th>Role</th><th>Email</th><th>Verification</th><th>Proof</th></tr></thead><tbody>${rows}</tbody></table>
  ${a ? `<p style="margin:12px 0 2px"><b>Subject:</b> ${esc(a.pitchSubject)}</p><pre class="pitch">${esc(a.pitchBody)}</pre><p style="margin:10px 0 2px"><b>Blurb to paste into the article</b></p><blockquote>${esc(a.publicationBlurb)}</blockquote>` : "<p class=\"sub\">No draft for this persona.</p>"}
</section>`;
}

function toHtml(brand: Brand, pubs: Publication[], persona: PersonaMode) {
  const open = pubs.filter((p) => !p.brandMentioned);
  const named = pubs.filter((p) => p.contacts.some((c) => !/^unresolved/i.test(c.fullName))).length;
  const waves = WAVES.map((w) => {
    const list = pubs.filter((p) => w.routes.includes(p.routeType));
    return `<h2>${esc(w.title)}</h2><p class="sub">${esc(w.blurb)} (${list.length} article${list.length === 1 ? "" : "s"})</p>${list.length ? list.map((p) => htmlCard(p, persona)).join("") : '<p class="sub">No articles in this wave.</p>'}`;
  }).join("");
  const v = brand.visibility;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(brand.name)} · Outreach Playbook</title><style>${CSS}</style></head><body>
<div class="bar"><span><b>${esc(brand.name)}</b> · Outreach Playbook</span><button onclick="window.print()">Print or save as PDF</button></div>
<div class="wrap">
<header class="cover"><div class="eyebrow">Branly AI · Outreach Playbook</div><h1>${esc(brand.name)}</h1><p class="sub">${esc(brand.category)} · ${esc(brand.domain)} · written for the ${esc(PERSONA_LABEL[persona])} desk</p>
<div class="stats"><div class="stat"><b>${pubs.length}</b><span>articles AI cites</span></div><div class="stat"><b>${open.length}</b><span>do not list ${esc(brand.name)}</span></div><div class="stat"><b>${named}</b><span>with a named contact</span></div></div></header>
<h2>What to say about ${esc(brand.name)}</h2><ul class="props">${brand.valueProps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<p class="sub">Rivals: ${esc(brand.competitors.join(", "))}</p>
${v ? `<h2>The question shoppers ask</h2><p>“${esc(v.question)}”<br><span class="sub">${esc(v.diagnosis)}. Visibility ${v.visibilityPct}% vs ${esc(v.leader)} ${v.leaderPct}% (illustrative demo figures).</span></p>` : ""}
${waves}
<p class="foot">Contacts marked “Not found yet” are placeholders. No email address or phone number was invented: every email shown came from a public page. Generated ${new Date().toISOString().slice(0, 10)}.</p>
</div></body></html>`;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const persona: PersonaMode = PERSONAS.find((x) => x === q.get("persona")) ?? "branly_agency";
  const format = q.get("format") === "md" ? "md" : "html";
  const snap = await getStore().getSnapshot();
  const brand = snap.brands.find((b) => b.id === q.get("brandId")) ?? snap.brands[0];
  if (!brand) return new Response("No brand", { status: 404 });
  const pubs = snap.publications.filter((p) => p.brandId === brand.id).sort((a, b) => impactScore(b) - impactScore(a) || a.name.localeCompare(b.name));

  if (format === "md") {
    return new Response(toMarkdown(brand, pubs, persona), {
      headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="${slug(brand.name)}-outreach-playbook.md"` },
    });
  }
  // HTML opens in the browser (inline) and prints cleanly to PDF.
  return new Response(toHtml(brand, pubs, persona), { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="${slug(brand.name)}-outreach-playbook.html"` } });
}
