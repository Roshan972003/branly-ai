import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function routeGroup(route: string): "Editorial" | "Affiliate / Commercial" | "Review Unit" {
  if (route === "Review Sample") return "Review Unit";
  if (route === "Affiliate Program" || route === "Sponsored Placement") return "Affiliate / Commercial";
  return "Editorial";
}
export const isSeedId = (id: string) => id.startsWith("seed_");
