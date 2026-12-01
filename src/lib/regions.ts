import type { Region, Resource } from "@/types/portal";
import { REGIONS } from "@/config/resources";
import { TIER_LIMITS, TIER_PRICES, type Market } from "@/config/pricing";

/** Made for this region specifically (not material shown in every region). */
export const isRegional = (r: Resource, region: Region) => r.regions.includes(region) && r.regions.length < REGIONS.length;
/** Shown in every region. */
export const isGlobal = (r: Resource) => r.regions.length >= REGIONS.length;

export interface TierRow { tier: number; accounts: string; openBanking: number; enhanced: number }
/** Monthly list price tiers for a market, straight from src/config/pricing.ts. */
export function tierRows(market: Market): TierRow[] {
  return TIER_PRICES[market].map(([openBanking, enhanced], i) => {
    const from = i === 0 ? 1 : TIER_LIMITS[i - 1]! + 1;
    const to = TIER_LIMITS[i]!;
    return { tier: i + 1, accounts: to === Infinity ? `${from}+` : `${from} to ${to}`, openBanking, enhanced };
  });
}
/** Lowest monthly price for each connection type. */
export function fromPrices(market: Market) {
  const rows = TIER_PRICES[market];
  return { openBanking: Math.min(...rows.map((r) => r[0])), enhanced: Math.min(...rows.map((r) => r[1])), samePrice: rows.every(([a, b]) => a === b) };
}
