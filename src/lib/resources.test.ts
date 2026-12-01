import { describe, expect, it } from "vitest";
import type { Resource } from "@/types/portal";
import { NO_FILTERS, freshness, groupByType, matchesFilters, regionLabel } from "./resources";

const base: Resource = {
  id: "r1", title: "Yavrio Cards", type: "Sales and product info", erp: ["Business Central"], regions: ["UK", "US"],
  thumbnailUrl: "", viewUrl: "", downloadUrl: null, description: "Card payments inside Business Central",
  addedOn: "2026-01-10", updatedOn: "2026-01-10",
};
const now = new Date("2026-12-01T12:00:00Z");

describe("resource freshness", () => {
  it("is New for 30 days after it was added", () => {
    expect(freshness({ ...base, addedOn: "2026-11-20", updatedOn: "2026-11-20" }, now)).toBe("New");
    expect(freshness({ ...base, addedOn: "2026-10-01", updatedOn: "2026-10-01" }, now)).toBeNull();
  });
  it("is Updated when an older file changed in the last 30 days", () => {
    expect(freshness({ ...base, updatedOn: "2026-11-18" }, now)).toBe("Updated");
  });
  it("has no label without dates", () => {
    const { addedOn: _a, updatedOn: _u, ...bare } = base;
    expect(freshness(bare, now)).toBeNull();
  });
});

describe("resource filters", () => {
  it("matches every search word across title, category and description", () => {
    expect(matchesFilters(base, { ...NO_FILTERS, search: "card business" })).toBe(true);
    expect(matchesFilters(base, { ...NO_FILTERS, search: "card treasury" })).toBe(false);
  });
  it("filters by Dynamics product, region and category", () => {
    expect(matchesFilters(base, { ...NO_FILTERS, erp: "Finance & Operations" })).toBe(false);
    expect(matchesFilters(base, { ...NO_FILTERS, region: "US" })).toBe(true);
    expect(matchesFilters(base, { ...NO_FILTERS, region: "Canada" })).toBe(false);
    expect(matchesFilters(base, { ...NO_FILTERS, type: "Pricing" })).toBe(false);
  });
});

describe("grouping", () => {
  it("keeps the fixed category order and drops empty categories", () => {
    const groups = groupByType([{ ...base, id: "p", type: "Pricing" }, base]);
    expect(groups.map((g) => g.type)).toEqual(["Sales and product info", "Pricing"]);
  });
  it("labels five regions as all regions", () => {
    expect(regionLabel(["UK", "EU", "US", "Canada", "Singapore"])).toBe("All regions");
    expect(regionLabel(["UK"])).toBe("UK");
  });
});
