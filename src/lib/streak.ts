import { FREEZES_PER_YEAR, STREAK_MILESTONES } from "@/config/bips";
import type { Streak, StreakMonth } from "@/types/portal";

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const back = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() - n, 1);

/**
 * Consecutive calendar months with at least one referral.
 * The current month never breaks the streak while it is in progress.
 * Each calendar year has FREEZES_PER_YEAR freezes that protect one missed month each (and count towards the streak).
 */
export function computeStreak(referralMonths: string[], now = new Date(), freezesPerYear = FREEZES_PER_YEAR): Streak {
  const made = new Set(referralMonths);
  const used = new Map<number, number>();
  const states = new Map<string, StreakMonth["state"]>();
  let count = 0;
  const cur = ym(now);
  if (made.has(cur)) count++;
  for (let i = 1; i < 240; i++) {
    const d = back(now, i); const k = ym(d);
    if (made.has(k)) { count++; states.set(k, "made"); continue; }
    const y = d.getFullYear();
    if ((used.get(y) ?? 0) < freezesPerYear && count > 0 && made.has(ym(back(now, i + 1)))) { used.set(y, (used.get(y) ?? 0) + 1); states.set(k, "frozen"); count++; continue; }
    break;
  }
  const months: StreakMonth[] = Array.from({ length: 12 }, (_, i) => {
    const k = ym(back(now, 11 - i));
    const state = k === cur ? "current" : states.get(k) ?? (made.has(k) ? "made" : "missed");
    return { month: k, state, made: made.has(k) };
  });
  return { count, months, freezesLeft: Math.max(0, freezesPerYear - (used.get(now.getFullYear()) ?? 0)), freezesPerYear };
}

/** Highest milestone reached, if any. */
export const milestoneReached = (count: number) => [...STREAK_MILESTONES].reverse().find((m) => count >= m) ?? null;
export const nextMilestone = (count: number) => STREAK_MILESTONES.find((m) => count < m) ?? null;
