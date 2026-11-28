/** Removes ```json fences the model sometimes wraps around its answer. */
export const stripFences = (t: string) => t.replace(/```(?:json|JSON)?/g, "").trim();

/** Returns the first balanced {...} or [...] in the text, respecting strings and escapes. */
function balanced(t: string, open: "{" | "["): string | null {
  const close = open === "{" ? "}" : "]";
  const start = t.indexOf(open);
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return t.slice(start, i + 1);
  }
  return null;
}

/** Fixes the usual model slips: smart quotes, trailing commas, comments. */
const repair = (s: string) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\/\/[^\n]*$/gm, "").replace(/,\s*([}\]])/g, "$1");

/** Safely pulls the first JSON object (or array) out of free text. Null when nothing parses. */
export function extractJson(text: string | undefined, kind: "object" | "array" = "object"): unknown | null {
  const raw = balanced(stripFences(text ?? ""), kind === "object" ? "{" : "[");
  if (!raw) return null;
  for (const cand of [raw, repair(raw)]) {
    try { return JSON.parse(cand); } catch { /* try the repaired text */ }
  }
  return null;
}

const strField = (t: string, k: string) => t.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`))?.[1]?.replace(/\\"/g, '"');
const arrField = (t: string, k: string) => {
  const m = t.match(new RegExp(`"${k}"\\s*:\\s*\\[([\\s\\S]*?)\\]`));
  return m ? [...m[1].matchAll(/"((?:[^"\\\\]|\\\\.)*)"/g)].map((x) => x[1].replace(/\\"/g, '"')) : [];
};

/** Deterministic last resort: regex-lifts the brand fields from text that is not valid JSON. */
export function looseBrandFacts(text: string) {
  const t = stripFences(text);
  return {
    name: strField(t, "name"), domain: strField(t, "domain"), category: strField(t, "category"),
    competitors: arrField(t, "competitors"), valueProps: arrField(t, "valueProps"), buyerQuestion: strField(t, "buyerQuestion"),
  };
}
