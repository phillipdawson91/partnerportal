import type { Erp, Region, Resource, ResourceType } from "@/types/portal";
import { NEW_FOR_DAYS, REGIONS, RESOURCE_TYPES } from "@/config/resources";

export interface ResourceFilters { search: string; erp: Erp | "all"; region: Region | "all"; type: ResourceType | "all" }
export const NO_FILTERS: ResourceFilters = { search: "", erp: "all", region: "all", type: "all" };

const DAY = 86_400_000;
const daysSince = (iso: string | undefined, now: Date) => (iso ? (now.getTime() - new Date(iso).getTime()) / DAY : Infinity);

/** "New" for NEW_FOR_DAYS after it was added; otherwise "Updated" for NEW_FOR_DAYS after a later change. */
export function freshness(r: Resource, now = new Date()): "New" | "Updated" | null {
  if (daysSince(r.addedOn, now) <= NEW_FOR_DAYS) return "New";
  const changedLater = !!r.updatedOn && !!r.addedOn && r.updatedOn.slice(0, 10) > r.addedOn.slice(0, 10);
  if (changedLater && daysSince(r.updatedOn, now) <= NEW_FOR_DAYS) return "Updated";
  return null;
}

export function matchesFilters(r: Resource, f: ResourceFilters): boolean {
  if (f.erp !== "all" && !r.erp.includes(f.erp)) return false;
  if (f.region !== "all" && !r.regions.includes(f.region)) return false;
  if (f.type !== "all" && r.type !== f.type) return false;
  const words = f.search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = `${r.title} ${r.type} ${r.description ?? ""}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}

export const hasFilters = (f: ResourceFilters) => !!f.search.trim() || f.erp !== "all" || f.region !== "all" || f.type !== "all";

/** Most recent first, so the latest version of anything is easiest to find. */
export const byRecency = (a: Resource, b: Resource) => (b.updatedOn ?? "").localeCompare(a.updatedOn ?? "") || a.title.localeCompare(b.title);

/** Groups in the fixed category order; empty categories are left out. */
export function groupByType(list: Resource[]): { type: ResourceType; items: Resource[] }[] {
  return RESOURCE_TYPES.map((type) => ({ type, items: list.filter((r) => r.type === type) })).filter((g) => g.items.length);
}

export function countByType(list: Resource[]): Partial<Record<ResourceType, number>> {
  const out: Partial<Record<ResourceType, number>> = {};
  for (const r of list) out[r.type] = (out[r.type] ?? 0) + 1;
  return out;
}

/** "Business Central" -> "BC", "Finance & Operations" -> "F&O", for compact card metadata. */
export const erpShort = (e: Erp) => (e === "Business Central" ? "BC" : "F&O");

/** "PDF · BC + F&O · US": the region only when it is specific, since most material applies everywhere. */
export function cardMeta(r: Pick<Resource, "format" | "erp" | "regions">, formatLabel?: string): string {
  return [formatLabel, r.erp.map(erpShort).join(" + "), r.regions.length < REGIONS.length ? r.regions.join(", ") : null].filter(Boolean).join(" · ");
}
export function regionLabel(regions: Region[]): string {
  return regions.length >= 5 ? "All regions" : regions.join(", ");
}

/**
 * Search ranking for the header search: every word must appear somewhere; title matches rank
 * above category matches, which rank above description matches. Newest first within a score.
 */
export function rankSearch(list: Resource[], query: string, limit = 30): Resource[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list.slice(0, limit);
  const scored = list.map((r) => {
    const title = r.title.toLowerCase(), type = r.type.toLowerCase(), rest = `${r.description ?? ""} ${r.regions.join(" ")}`.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (title.includes(w)) score += title.startsWith(w) || title.includes(` ${w}`) ? 4 : 3;
      else if (type.includes(w)) score += 2;
      else if (rest.includes(w)) score += 1;
      else return { r, score: -1 };
    }
    return { r, score };
  });
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || byRecency(a.r, b.r)).slice(0, limit).map((x) => x.r);
}
