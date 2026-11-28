import { getStore } from "@/db/store";
import { PERSONAS, type PersonaMode } from "@/lib/types";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const p = q.get("persona");
  const brandId = q.get("brandId");
  const persona: PersonaMode = PERSONAS.find((x) => x === p) ?? "branly_agency";
  const format = q.get("format");
  const snap = await getStore().getSnapshot();
  const brand = snap.brands.find((b) => b.id === brandId) ?? snap.brands[0];
  const publications = snap.publications.filter((x) => x.brandId === brand?.id);

  if (format === "mailmerge") {
    const mh = ["publication", "article_url", "contact_name", "first_name", "role", "email", "verification", "linkedin", "subject", "body"];
    const mrows = publications.flatMap((pub) => {
      const a = pub.assets[persona];
      return pub.contacts
        .filter((c) => c.email && !/^unresolved/i.test(c.fullName))
        .map((c) => [pub.name, pub.articleUrl, c.fullName, c.fullName.split(" ")[0], c.roleCategory, c.email, c.verificationStatus, c.linkedinUrl, a?.pitchSubject, a?.pitchBody.replace(/^Hi [^,]+,/, `Hi ${c.fullName.split(" ")[0]},`)]);
    });
    const mcsv = [mh, ...mrows].map((r) => r.map(esc).join(",")).join("\r\n");
    return new Response("\uFEFF" + mcsv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${(brand?.name ?? "all").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-mail-merge-${persona}.csv"` } });
  }

  const head = [
    "Publication", "Domain", "Region", "Article", "Article URL", "Brand mentioned", "Competitors cited",
    "Entry route", "Listing criteria", "Target words", "Format", "Status",
    ...["Author", "Section Editor", "Partnerships"].flatMap((r) => [
      `${r} name`, `${r} email`, `${r} LinkedIn`, `${r} verification`, `${r} provenance URL`, `${r} confidence`,
    ]),
    "Persona", "Pitch subject", "Pitch body", "Blurb",
    "Day 4 subject", "Day 4 body", "Day 9 subject", "Day 9 body",
  ];
  const roles = ["Author", "Section Editor", "Affiliate / Partnerships"] as const;
  const rows = publications.map((pub) => {
    const a = pub.assets[persona];
    return [
      pub.name, pub.domain, pub.region, pub.articleTitle, pub.articleUrl, pub.brandMentioned ? "Yes" : "No",
      pub.competitorsMentioned.join("; "), pub.routeType, pub.listingCriteria.join("; "),
      pub.articleAnatomy.wordCountAvg, pub.articleAnatomy.formatStyle, pub.outreachStatus,
      ...roles.flatMap((r) => {
        const c = pub.contacts.find((x) => x.roleCategory === r);
        return [c?.fullName, c?.email, c?.linkedinUrl, c?.verificationStatus, c?.provenanceUrl, c?.confidenceScore];
      }),
      persona, a?.pitchSubject, a?.pitchBody, a?.publicationBlurb,
      a?.followUpDay4Subject, a?.followUpDay4Body, a?.followUpDay9Subject, a?.followUpDay9Body,
    ];
  });
  const csv = [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="branly-outreach-${(brand?.name ?? "all").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${persona}.csv"`,
    },
  });
}
