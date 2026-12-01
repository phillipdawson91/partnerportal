import type { Campaign, Partner } from "@/types/portal";

export const isEligible = (c: Campaign, p: Pick<Partner, "id" | "bracket" | "territory">) => {
  const e = c.eligibility;
  return e.kind === "all" || (e.kind === "bracket" && e.brackets.includes(p.bracket))
    || (e.kind === "territory" && e.territories.includes(p.territory)) || (e.kind === "partners" && e.partnerIds.includes(p.id));
};
/** Campaign dates are inclusive, as YYYY-MM-DD. */
export const isActive = (c: Campaign, today = new Date().toISOString().slice(0, 10)) => c.start <= today && today <= c.end;
export const daysLeft = (c: Campaign, now = new Date()) => {
  const end = new Date(`${c.end}T23:59:59`);
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 864e5));
};
/** Referral Bips during the campaigns that apply. Multipliers do not stack: the biggest one wins. */
export function boostReferral(base: number, active: Campaign[]) {
  const f = Math.max(1, ...active.map((c) => (c.boost.kind === "multiplier" ? c.boost.factor : 1)));
  return { bips: Math.round(base * f), boosted: f > 1 };
}
export const boostLabel = (c: Campaign) =>
  c.boost.kind === "multiplier" ? `${c.boost.factor === 2 ? "Double" : `${c.boost.factor}x`} Bips on referrals` : `Bonus mission: ${c.boost.mission}`;
