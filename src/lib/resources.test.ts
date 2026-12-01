import { describe, expect, it } from "vitest";
import type { Resource } from "@/types/portal";
import { NO_FILTERS, cardMeta, freshness, groupByType, matchesFilters, rankSearch, regionLabel } from "./resources";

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

describe("card details line", () => {
  it("is short, and names the region only when it is specific", () => {
    expect(cardMeta({ format: "pdf", erp: ["Business Central", "Finance & Operations"], regions: ["UK", "EU", "US", "Canada", "Singapore"] }, "PDF")).toBe("PDF · BC + F&O");
    expect(cardMeta({ format: "pdf", erp: ["Business Central"], regions: ["US"] }, "PDF")).toBe("PDF · BC · US");
  });
});

describe("header search ranking", () => {
  const mk = (id: string, title: string, type: Resource["type"], description = ""): Resource => ({ ...base, id, title, type, description });
  const list = [mk("b", "Yavrio Brochure", "Sales and product info", "Pricing for every budget"), mk("p", "Yavrio UK Price List", "Pricing"), mk("u", "Pricing: US", "Pricing")];
  it("puts title matches first and drops non-matches", () => {
    expect(rankSearch(list, "pricing").map((r) => r.id)).toEqual(["u", "p", "b"]);
    expect(rankSearch(list, "price list").map((r) => r.id)).toEqual(["p"]);
    expect(rankSearch(list, "treasury")).toEqual([]);
  });
});
