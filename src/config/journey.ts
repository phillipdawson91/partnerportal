import type { BipsActivity, JourneyStage } from "@/types/portal";

export interface JourneyLevel {
  stage: JourneyStage;
  description: string;
  mission: string;
  next: JourneyStage | null;
  rewards: BipsActivity[];
  /** The one next best action on Home. {manager} is the partner manager's first name. */
  action: { title: string; cta: string; to: "book" | "refer" | "/agreement" | "/rewards" };
}

export const JOURNEY_LEVELS: JourneyLevel[] = [
  {
    stage: "Potential",
    description: "Your partnership starts here. Get the foundations in place.",
    mission: "Sign the partner agreement to reach Signed.",
    next: "Signed",
    rewards: ["agreement_signed"],
    action: { title: "Sign your partner agreement", cta: "Review agreement", to: "/agreement" },
  },
  {
    stage: "Signed",
    description: "Your agreement is in place. Time to learn the product and tell your network.",
    mission: "Finish your onboarding session, get portal access and publish your announcement to reach Enabled.",
    next: "Enabled",
    rewards: ["enabled", "linkedin_announcement"],
    action: { title: "Book your onboarding session with {manager}", cta: "Book a call", to: "book" },
  },
  {
    stage: "Enabled",
    description: "You are trained and ready to spot good customer opportunities.",
    mission: "Send your first referral to reach Referral received.",
    next: "Referral received",
    rewards: ["referral_received", "first_referral"],
    action: { title: "Send your first referral", cta: "Refer a customer", to: "refer" },
  },
  {
    stage: "Referral received",
    description: "Your first customer is in the pipeline. Now build a repeatable way of working.",
    mission: "Finish account mapping and agree your referral commitment to reach Activated.",
    next: "Activated",
    rewards: [],
    action: { title: "Complete account mapping with {manager}", cta: "Book a call", to: "book" },
  },
  {
    stage: "Activated",
    description: "Account mapping is complete and your referral commitment is agreed.",
    mission: "Build a 3 month referral streak to reach Consistent.",
    next: "Consistent",
    rewards: ["referral_received", "streak_3"],
    action: { title: "Refer a customer this month to grow your streak", cta: "Refer a customer", to: "refer" },
  },
  {
    stage: "Consistent",
    description: "You refer regularly and have built a steady partnership. Keep your streak going.",
    mission: "Keep your monthly streak alive and grow customer processing volume.",
    next: null,
    rewards: ["streak_6", "streak_12", "processing_volume"],
    action: { title: "Keep your streak going this month", cta: "Refer a customer", to: "refer" },
  },
];
