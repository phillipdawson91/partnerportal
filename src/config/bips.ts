// All Bips values live here. Setup and enablement are deliberately the most generous.
import type { BipsActivity } from "@/types/portal";

export const ACTIVITIES: Record<BipsActivity, { label: string; bips: number; once: boolean; hint: string }> = {
  agreement_signed: { label: "Sign your agreement", bips: 1000, once: true, hint: "Awarded when your partner agreement is signed." },
  enabled: { label: "Get enabled", bips: 750, once: true, hint: "Finish onboarding and training with your partner manager." },
  linkedin_announcement: { label: "Announce us on LinkedIn", bips: 500, once: true, hint: "Post about your Yavrio partnership and share the link." },
  first_referral: { label: "First referral bonus", bips: 750, once: true, hint: "A one-off bonus for your very first referral." },
  referral_received: { label: "Referral received", bips: 150, once: false, hint: "Every customer you refer." },
  case_study: { label: "Case study push", bips: 400, once: false, hint: "Help us publish or promote a joint customer story." },
  processing_volume: { label: "Customer processing volume", bips: 25, once: false, hint: "25 Bips for every £100,000 your customers process each month." },
  streak_3: { label: "3 month streak", bips: 300, once: false, hint: "Refer at least one customer every month for 3 months in a row." },
  streak_6: { label: "6 month streak", bips: 750, once: false, hint: "Keep your monthly streak going for 6 months." },
  streak_12: { label: "12 month streak", bips: 1500, once: false, hint: "A full year of monthly referrals." },
  campaign_bonus: { label: "Campaign bonus", bips: 0, once: false, hint: "Extra Bips from a time-limited campaign." },
};
/** Default streak milestone Bips. Yavrio staff can change these in the back office. */
export const STREAK_MILESTONES = [3, 6, 12] as const;
export const DEFAULT_STREAK_BIPS = { 3: ACTIVITIES.streak_3.bips, 6: ACTIVITIES.streak_6.bips, 12: ACTIVITIES.streak_12.bips };
export const streakActivity = (n: 3 | 6 | 12) => `streak_${n}` as const;
/** Streak freezes per calendar year. Each one protects a single missed month. */
export const FREEZES_PER_YEAR = 1;
/** Months in a row needed for the Consistent level. */
export const CONSISTENT_STREAK = 3;
export const VOLUME_STEP = 100_000;

export interface Reward { id: string; name: string; detail: string; bips: number }
export const REWARDS: Reward[] = [
  { id: "coffee-25", name: "Coffee voucher £25", detail: "For the team caffeine fund.", bips: 300 },
  { id: "coffee-100", name: "Coffee vouchers £100", detail: "Our biggest coffee reward.", bips: 1000 },
  { id: "lunch", name: "Lunch outing with Yavrio", detail: "Lunch with your partner manager and the team.", bips: 2500 },
  { id: "team-day", name: "Team day out", detail: "A spa day or activity for your team.", bips: 6000 },
  { id: "retreat", name: "Retreat", detail: "A team retreat, planned with you.", bips: 15000 },
];
