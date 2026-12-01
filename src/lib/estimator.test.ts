import { describe, expect, it } from "vitest";
import { estimate, tierForAccounts } from "./estimator";

const base = { market: "UK" as const, connection: "Open Banking" as const, accounts: 1, addOns: [], yearlyCardVolume: 0, rate: 0.1 };

describe("estimator", () => {
  it("maps accounts to tiers", () => {
    expect([2, 3, 6, 7, 15, 16, 25, 26].map(tierForAccounts)).toEqual([1, 2, 2, 3, 3, 4, 4, 5]);
  });
  it("UK tier 1 at 10% earns 7.90 a month", () => {
    expect(estimate(base).partnerMonthly).toBeCloseTo(7.9);
  });
  it("US enhanced treasury tier 3 costs 799", () => {
    expect(estimate({ ...base, market: "US", connection: "Enhanced Treasury Connection", accounts: 10 }).customerMonthly).toBe(799);
  });
  it("adds 0.3% of card volume times the rate", () => {
    // 79 + 1,200,000*0.003/12 = 79 + 300 = 379; *0.2 = 75.8
    expect(estimate({ ...base, yearlyCardVolume: 1_200_000, rate: 0.2 }).partnerMonthly).toBeCloseTo(75.8);
  });
  it("Canada add-ons: TMS 5,099 plus Magic Bank Rec 370", () => {
    expect(estimate({ ...base, market: "CA", addOns: ["tms", "mbr"] }).addOnTotal).toBe(5469);
  });
});
