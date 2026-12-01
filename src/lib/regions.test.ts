import { describe, expect, it } from "vitest";
import type { Resource } from "@/types/portal";
import { fromPrices, isGlobal, isRegional, tierRows } from "./regions";
import { hubBySlug, hubForTerritory } from "@/config/regions";

const res = (regions: Resource["regions"]): Resource => ({ id: "x", title: "x", type: "Pricing", erp: ["Business Central"], regions, thumbnailUrl: "", viewUrl: "", downloadUrl: null });

describe("regional hubs", () => {
  it("separates regional material from material shown everywhere", () => {
    expect(isRegional(res(["US"]), "US")).toBe(true);
    expect(isRegional(res(["US", "Canada"]), "Canada")).toBe(true);
    expect(isRegional(res(["UK", "EU", "US", "Canada", "Singapore"]), "US")).toBe(false);
    expect(isGlobal(res(["UK", "EU", "US", "Canada", "Singapore"]))).toBe(true);
    expect(isRegional(res(["UK"]), "US")).toBe(false);
  });
  it("reads US and Canada list prices from the pricing config", () => {
    expect(fromPrices("US")).toEqual({ openBanking: 59, enhanced: 119, samePrice: false });
    expect(fromPrices("CA")).toEqual({ openBanking: 79, enhanced: 159, samePrice: false });
    expect(fromPrices("UK").samePrice).toBe(true);
    expect(tierRows("US")[0]).toEqual({ tier: 1, accounts: "1 to 2", openBanking: 59, enhanced: 119 });
    expect(tierRows("CA")[4]).toEqual({ tier: 5, accounts: "26+", openBanking: 2049, enhanced: 4099 });
  });
  it("finds hubs by address and by partner territory", () => {
    expect(hubBySlug("Canada")?.region).toBe("Canada");
    expect(hubBySlug("mars")).toBeNull();
    expect(hubForTerritory("US").slug).toBe("us");
    expect(hubForTerritory("Singapore").slug).toBe("uk");
  });
});
