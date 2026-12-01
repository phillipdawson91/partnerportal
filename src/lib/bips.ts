import { ACTIVITIES, REWARDS, VOLUME_STEP, type Reward } from "@/config/bips";
import type { BipsLedger } from "@/types/portal";

export const volumeBips = (monthlyVolume: number) => Math.floor(monthlyVolume / VOLUME_STEP) * ACTIVITIES.processing_volume.bips;

export function balance(l: BipsLedger) {
  const earned = l.events.filter((e) => e.status === "Awarded").reduce((s, e) => s + e.bips, 0);
  const spent = l.redemptions.reduce((s, r) => s + r.bips, 0);
  return { earned, spent, available: earned - spent };
}

/** The cheapest reward the partner cannot yet afford, and progress towards it (0 to 1). */
export function nextReward(available: number, rewards: Reward[] = REWARDS) {
  const sorted = [...rewards].sort((a, b) => a.bips - b.bips);
  const next = sorted.find((r) => r.bips > available) ?? null;
  return { next, progress: next ? Math.max(0, available) / next.bips : 1, toGo: next ? next.bips - available : 0 };
}

export function canRedeem(l: BipsLedger, reward: Reward) {
  return balance(l).available >= reward.bips;
}

/** Awarded Bips grouped by referral, so points can sit next to each deal. */
export function bipsByReferral(l: BipsLedger): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of l.events) {
    if (e.status !== "Awarded" || !e.referralId) continue;
    m.set(e.referralId, (m.get(e.referralId) ?? 0) + e.bips);
  }
  return m;
}
