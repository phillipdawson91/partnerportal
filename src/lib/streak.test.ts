import { describe, expect, it } from "vitest";
import { computeStreak, milestoneReached } from "./streak";
import { boostReferral, isEligible, daysLeft } from "./campaigns";
import { DEFAULT_STREAK_BIPS } from "@/config/bips";
import type { Campaign } from "@/types/portal";

const now = new Date(2026, 10, 11); // 11 Nov 2026

describe("monthly streak", () => {
  it("counts consecutive months and the current month", () => {
    expect(computeStreak(["2026-09", "2026-10", "2026-11"], now).count).toBe(3);
  });
  it("a current month with no referral yet does not break the streak", () => {
    expect(computeStreak(["2026-09", "2026-10"], now).count).toBe(2);
  });
  it("one freeze per year protects a single missed month", () => {
    const s = computeStreak(["2026-08", "2026-10", "2026-11"], now);
    expect(s.count).toBe(4);
    expect(s.freezesLeft).toBe(0);
    expect(s.months.find((m) => m.month === "2026-09")?.state).toBe("frozen");
  });
  it("a second missed month in the same year ends the streak", () => {
    expect(computeStreak(["2026-06", "2026-08", "2026-10", "2026-11"], now).count).toBe(4);
  });
  it("shows the last 12 months with the current one last", () => {
    const s = computeStreak([], now);
    expect(s.months).toHaveLength(12);
    expect(s.months[11]).toMatchObject({ month: "2026-11", state: "current" });
  });
  it("milestones are 3, 6 and 12 months worth 300, 750 and 1,500 Bips", () => {
    expect(milestoneReached(5)).toBe(3);
    expect(milestoneReached(12)).toBe(12);
    expect(DEFAULT_STREAK_BIPS).toEqual({ 3: 300, 6: 750, 12: 1500 });
  });
});

const camp = (over: Partial<Campaign> = {}): Campaign => ({ id: "c", name: "", description: "", start: "2026-11-01", end: "2026-11-23", eligibility: { kind: "all" }, boost: { kind: "multiplier", factor: 2 }, ...over });

describe("campaigns", () => {
  it("2x campaign doubles referral Bips and tags them boosted", () => {
    expect(boostReferral(150, [camp()])).toEqual({ bips: 300, boosted: true });
  });
  it("no campaign means no boost", () => {
    expect(boostReferral(150, [])).toEqual({ bips: 150, boosted: false });
  });
  it("bracket campaigns only reach that bracket", () => {
    const c = camp({ eligibility: { kind: "bracket", brackets: ["A"] } });
    expect(isEligible(c, { id: "p", bracket: "C", territory: "UK" })).toBe(false);
    expect(isEligible(c, { id: "p", bracket: "A", territory: "UK" })).toBe(true);
  });
  it("counts days left including the end date", () => {
    expect(daysLeft(camp(), new Date(2026, 10, 11, 12))).toBe(13);
  });
});

import { buildBook } from "./book";
describe("your book", () => {
  it("adds up live customers at 10% of list price", () => {
    const r = (id: string, stage: "Live" | "Signed", accounts: number) => ({
      id, reference: id, customer: id, website: "", referredOn: "2026-01-01", referredBy: "", stage, lastUpdate: "", expectedGoLive: null,
      erp: "Business Central" as const, products: [], banks: [{ name: "B", country: "UK", accounts, connectionType: "Open Banking" as const }],
      timeline: stage === "Live" ? [{ stage: "Live" as const, date: "2026-06-01" }] : [],
    });
    const b = buildBook([r("a", "Live", 3), r("b", "Signed", 3)], 0.1, now);
    expect(b.annual).toBeCloseTo(149 * 12 * 0.1); // Tier 2 UK, £149 a month
    expect(b.liveCustomers).toBe(1);
  });
});
