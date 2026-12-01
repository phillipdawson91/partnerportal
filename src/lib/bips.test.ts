import { describe, expect, it } from "vitest";
import { balance, bipsByReferral, canRedeem, nextReward, volumeBips } from "./bips";
import { ACTIVITIES, REWARDS } from "@/config/bips";
import type { BipsEvent, BipsLedger } from "@/types/portal";

const ev = (bips: number, status: BipsEvent["status"] = "Awarded"): BipsEvent => ({ id: String(Math.random()), activity: "referral_received", bips, date: "2026-01-01", note: "", status });

describe("bips", () => {
  it("setup and enablement are worth more than a single referral", () => {
    expect(ACTIVITIES.agreement_signed.bips).toBeGreaterThan(ACTIVITIES.referral_received.bips);
    expect(ACTIVITIES.enabled.bips).toBeGreaterThan(ACTIVITIES.referral_received.bips);
  });
  it("pending and declined claims do not count", () => {
    expect(balance({ events: [ev(500), ev(400, "Pending"), ev(300, "Declined")], redemptions: [] }).available).toBe(500);
  });
  it("redemptions are taken off the balance", () => {
    expect(balance({ events: [ev(1000)], redemptions: [{ id: "x", rewardId: "coffee-25", rewardName: "", bips: 300, date: "", status: "Requested" }] }).available).toBe(700);
  });
  it("25 Bips per full £100,000 processed", () => {
    expect(volumeBips(250_000)).toBe(50);
  });
  it("next reward after 1,000 Bips is lunch, 1,500 to go", () => {
    expect(nextReward(1000)).toMatchObject({ next: { id: "lunch" }, toGo: 1500 });
  });
  it("cannot redeem without enough Bips", () => {
    expect(canRedeem({ events: [ev(299)], redemptions: [] }, REWARDS[0]!)).toBe(false);
  });
  it("coffee rewards never exceed £100", () => {
    expect(REWARDS.filter((r) => r.id.startsWith("coffee")).every((r) => Number(r.name.match(/£(\d+)/)?.[1]) <= 100)).toBe(true);
  });
  it("points per customer count awarded events only", () => {
    const l: BipsLedger = {
      events: [
        { ...ev(150), referralId: "r-1" },
        { ...ev(200), referralId: "r-1" },
        { ...ev(400, "Pending"), referralId: "r-2" },
        { ...ev(150), referralId: "r-3", status: "Declined" },
        ev(1000),
      ],
      redemptions: [],
    };
    const m = bipsByReferral(l);
    expect(m.get("r-1")).toBe(350);
    expect(m.has("r-2")).toBe(false);
    expect(m.has("r-3")).toBe(false);
  });
});
