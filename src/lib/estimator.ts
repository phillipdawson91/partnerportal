import { ADD_ONS, CARD_COMMISSION_SHARE, TIER_LIMITS, TIER_PRICES, type Market } from "@/config/pricing";
import type { ConnectionType } from "@/types/portal";

export function tierForAccounts(accounts: number): number {
  return TIER_LIMITS.findIndex((limit) => accounts <= limit) + 1;
}

export interface EstimateInput {
  market: Market; connection: ConnectionType; accounts: number; addOns: string[]; yearlyCardVolume: number; rate: number;
}

export function estimate(i: EstimateInput) {
  const tier = tierForAccounts(Math.max(1, i.accounts));
  const col = i.market !== "UK" && i.connection === "Enhanced Treasury Connection" ? 1 : 0;
  const tierPrice = TIER_PRICES[i.market][tier - 1]![col];
  const addOnTotal = ADD_ONS.filter((a) => i.addOns.includes(a.id)).reduce((s, a) => s + (a.price[i.market] ?? 0), 0);
  const customerMonthly = tierPrice + addOnTotal;
  const cardMonthly = (i.yearlyCardVolume * CARD_COMMISSION_SHARE) / 12;
  const partnerMonthly = (customerMonthly + cardMonthly) * i.rate;
  const partnerYearly = partnerMonthly * 12;
  return {
    tier, tierPrice, addOnTotal, customerMonthly, customerYearly: customerMonthly * 12,
    partnerMonthly, partnerYearly, cumulative: { y1: partnerYearly, y3: partnerYearly * 3, y5: partnerYearly * 5 },
  };
}
