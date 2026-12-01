import { describe, expect, it } from "vitest";
import { familySummary, lastQuarters, quarterlyReport, winRate } from "./reports";
import type { Referral, ReferralStage } from "@/types/portal";

const ref = (id: string, on: string, products: Referral["products"], signed?: string, lost?: string): Referral => ({
  id, reference: id, customer: id, website: "", referredOn: on, referredBy: "", erp: "Business Central",
  stage: (lost ? "Closed lost" : signed ? "Signed" : "Referred") as ReferralStage, lastUpdate: on, expectedGoLive: null, banks: [], products,
  timeline: [{ stage: "Referred", date: on }, ...(signed ? [{ stage: "Signed" as const, date: signed }] : []), ...(lost ? [{ stage: "Closed lost" as const, date: lost }] : [])],
});

describe("partner reports", () => {
  it("lists quarters across a year boundary", () => {
    expect(lastQuarters(new Date("2026-02-10"), 3)).toEqual(["2025 Q3", "2025 Q4", "2026 Q1"]);
  });
  it("counts a sale in the quarter it was signed and in each product family once", () => {
    const rows = quarterlyReport([ref("a", "2025-12-01", ["Bank feeds", "Bank reconciliation", "Payments"], "2026-01-15")], ["2025 Q4", "2026 Q1"]);
    expect(rows[0]).toMatchObject({ referred: 1, sold: 0 });
    expect(rows[1]!.sold).toBe(1);
    expect(rows[1]!.byFamily).toEqual({ Connectivity: 1, AP: 1, AR: 0, Treasury: 0 });
  });
  it("cumulative sold includes sales before the window", () => {
    const rows = quarterlyReport([ref("a", "2024-01-01", ["Payments"], "2024-02-01"), ref("b", "2026-01-01", ["Payments"], "2026-01-02")], ["2026 Q1"]);
    expect(rows[0]!.cumulativeSold).toBe(2);
  });
  it("Direct Debit and Card payments are AR, Treasury management is Treasury", () => {
    const s = familySummary([ref("a", "2026-01-01", ["Direct Debit", "Card payments"], "2026-02-01"), ref("b", "2026-01-01", ["Treasury management"])]);
    expect(s.find((x) => x.family === "AR")).toMatchObject({ sold: 1, open: 0 });
    expect(s.find((x) => x.family === "Treasury")).toMatchObject({ sold: 0, open: 1 });
  });
  it("win rate is sold over sold plus lost", () => {
    expect(winRate([ref("a", "2026-01-01", [], "2026-02-01"), ref("b", "2026-01-01", [], undefined, "2026-02-01"), ref("c", "2026-01-01", [])])).toBe(0.5);
  });
});
