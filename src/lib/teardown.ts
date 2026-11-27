import type { Brand, Publication } from "./types";

const MAP: [RegExp, RegExp][] = [
  [/price|₹|\$/i, /₹|\$/],
  [/battery|hours|playback/i, /\d+\s?h\b/i],
  [/anc|noise/i, /ANC|dB/],
  [/spf|filter|iso|lab|test|weight|stack|drop|spec/i, /ISO|lab|tested|SPF|dB|mm|\d+\s?g\b|Woolmark|BASF/i],
  [/affiliate|skimlinks|buy|retailer|link/i, /affiliate/i],
  [/review|sample|unit/i, /review|seeding|sample/i],
  [/quote|expert|dermatolog|verdict/i, /dermatolog|patch|lab|rated|★/i],
  [/texture|white cast|skin|best for|climate|heat/i, /white cast|fragrance|comedogenic|Indian|heat/i],
];

export interface TeardownRow { attribute: string; counter: string; matched: boolean }

/** Pairs each attribute the cited article asks for with the closest proof point the brand actually has. */
export function teardown(pub: Publication, brand: Brand): TeardownRow[] {
  const attrs = [...new Set([...pub.articleAnatomy.keyFields, ...pub.listingCriteria])].filter((a) => !/awaiting/i.test(a)).slice(0, 7);
  if (pub.articleAnatomy.affiliateNetwork && !attrs.some((a) => /affiliate|skimlinks/i.test(a))) attrs.push(`Affiliate links (${pub.articleAnatomy.affiliateNetwork})`);
  return attrs.map((attribute) => {
    const rule = MAP.find(([a]) => a.test(attribute));
    const hit = rule ? brand.valueProps.find((v) => rule[1].test(v)) : undefined;
    return hit ? { attribute, counter: hit, matched: true } : { attribute, counter: `No matching proof point yet. Add a verified ${attribute.toLowerCase()}.`, matched: false };
  });
}
