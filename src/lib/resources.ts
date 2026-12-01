import type { Erp, Region, Resource, ResourceType } from "@/types/portal";
import { NEW_FOR_DAYS, RESOURCE_TYPES } from "@/config/resources";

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

/** "Business Central" -> "BC" etc. for compact card metadata. */
export const erpShort = (e: Erp) => (e === "Business Central" ? "Business Central" : "F&O");
export function regionLabel(regions: Region[]): string {
  return regions.length >= 5 ? "All regions" : regions.join(", ");
}
