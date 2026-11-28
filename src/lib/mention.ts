const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]?");
/** Brand names that are also ordinary English words. These need an exact-case match in a brand context. */
const GENERIC = new Set(["nothing", "minimalist", "sugar", "noise", "boat", "atomic", "simple", "plum", "pure"]);

/**
 * Does the page text mention the brand? Ordinary words used as brand names (Nothing, Minimalist) only count when
 * written as the brand: exact capitalisation followed by a product word, "Be Minimalist", or the brand's own domain.
 */
export function mentionsBrand(text: string, name: string, domain?: string): boolean {
  if (domain && new RegExp(esc(domain.replace(/^www\./, "")), "i").test(text)) return true;
  const full = name.trim();
  if (GENERIC.has(full.toLowerCase())) {
    const exact = new RegExp(`(?:\\bBe\\s)?\\b${esc(full)}(?=\\s[A-Z0-9(])`).test(text);
    return exact || new RegExp(`\\bBe ${esc(full)}\\b`).test(text);
  }
  if (new RegExp(`\\b${esc(full)}\\b`, "i").test(text)) return true;
  const first = full.split(/\s+/)[0];
  return full.includes(" ") && first.length >= 6 && !GENERIC.has(first.toLowerCase()) && new RegExp(`\\b${esc(first)}\\b`, "i").test(text);
}
