// Monthly list prices. Edit here only.
export type Market = "UK" | "US" | "CA";
export const CURRENCY: Record<Market, "GBP" | "USD" | "CAD"> = { UK: "GBP", US: "USD", CA: "CAD" };
export const MARKET_LABEL: Record<Market, string> = { UK: "UK (GBP)", US: "US (USD)", CA: "Canada (CAD)" };

/** [openBanking, enhancedTreasury] per tier. UK has one price per tier. */
export const TIER_PRICES: Record<Market, [number, number][]> = {
  UK: [[79, 79], [149, 149], [299, 299], [599, 599], [999, 999]],
  US: [[59, 119], [189, 379], [399, 799], [849, 1699], [1499, 2999]],
  CA: [[79, 159], [259, 519], [549, 1099], [1159, 2319], [2049, 4099]],
};

/** Upper account limit per tier. Tier 5 is unlimited. */
export const TIER_LIMITS = [2, 6, 15, 25, Infinity];

export interface AddOn { id: string; label: string; price: Record<Market, number | null> }
export const ADD_ONS: AddOn[] = [
  { id: "tms", label: "Full Treasury Management", price: { UK: 2499, US: 3749, CA: 5099 } },
  { id: "dd", label: "Direct Debit", price: { UK: 99, US: null, CA: null } },
  { id: "mbr", label: "Magic Bank Rec", price: { UK: 250, US: 270, CA: 370 } },
];

/** Share of card value processed that counts toward the commission base. */
export const CARD_COMMISSION_SHARE = 0.003;
