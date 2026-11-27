import type { Brand, Publication } from "./types";
import { wordCount } from "./utils";

const HYPE = ["revolutionary", "game-changing", "game changing", "best-in-class", "best in class", "cutting-edge", "cutting edge"];
const NUMERIC = /[₹$]\s?\d[\d,]*(?:\.\d+)?|\d+(?:\.\d+)?\s?(?:%|★|hrs?\b|h\b|dB\b|mins?\b|mm\b|km\b|g\b)|ISO\s?\d+|SPF\s?\d+|PA\+{2,}/gi;

export interface Check { key: string; label: string; ok: boolean; detail: string }

/** LLM extractability, 0-100: four checks worth 25 points each. Runs client-side as the blurb is edited. */
export function extractability(blurb: string, pub: Pick<Publication, "articleAnatomy">, brand: Pick<Brand, "name" | "category">) {
  const words = wordCount(blurb);
  const target = pub.articleAnatomy.wordCountAvg;
  const bullets = /bullet/i.test(pub.articleAnatomy.formatStyle);
  const lenOk = bullets || (target > 0 && Math.abs(words - target) <= target * 0.2);
  const nums = new Set((blurb.match(NUMERIC) ?? []).map((m) => m.toLowerCase().replace(/\s/g, "")));
  const first = blurb.trim().split(/(?<=[.!?])\s|\n/)[0] ?? "";
  const cats = brand.category.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const entity = first.toLowerCase().includes(brand.name.toLowerCase()) && cats.some((c) => first.toLowerCase().includes(c));
  const hype = HYPE.filter((h) => blurb.toLowerCase().includes(h));
  const checks: Check[] = [
    { key: "len", label: "Length fits list", ok: lenOk, detail: bullets ? "Bullet format" : `${words} of ${target} words (±20%)` },
    { key: "nums", label: "2+ hard numbers", ok: nums.size >= 2, detail: `${nums.size} found` },
    { key: "entity", label: "Brand + category in sentence 1", ok: entity, detail: entity ? "Named up front" : "Add both to the first sentence" },
    { key: "hype", label: "No hype words", ok: hype.length === 0, detail: hype.length ? `Remove: ${hype.join(", ")}` : "Clean" },
  ];
  return { score: checks.filter((c) => c.ok).length * 25, checks };
}
