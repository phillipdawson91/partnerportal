export type Role = "partner_admin" | "partner_member" | "yavrio_staff";
export type JourneyStage = "Potential" | "Signed" | "Enabled" | "Referral received" | "Activated" | "Consistent";
export type Bracket = "A" | "B" | "C" | "D" | "E";
export type Health = "Good" | "Meh" | "Bad";
export type Erp = "Business Central" | "Finance & Operations";
export type LiveStatus = "live" | "implementing" | "evaluating";
export type ConnectionType = "Open Banking" | "Enhanced Treasury Connection";
export type ReferralStage = "Referred" | "In discovery" | "Proposal sent" | "Signed" | "Onboarding" | "Live" | "Closed lost";
export type Product =
  | "Bank feeds" | "Payments" | "Payment approvals" | "Direct Debit" | "Card payments"
  | "Bank reconciliation" | "Treasury management" | "Fraud";
export type Region = "UK" | "EU" | "US" | "Canada" | "Singapore";
export type ResourceType =
  | "Sales and product info" | "Sales plays" | "Customer stories" | "Interactive demos" | "Webinars"
  | "How-to guides" | "Pricing" | "Tools and calculators" | "Brand assets" | "Legal";
export type ResourceFormat = "pdf" | "deck" | "doc" | "sheet" | "video" | "image" | "demo" | "link" | "zip" | "other";
export type AgreementStatus = "Not sent" | "Sent for signature" | "Signed" | "Declined";

/** access: "active" once the user's firm is linked to a partner record; otherwise they see Request access. */
export type Access = "active" | "none" | "requested";
export interface Me { id: string; name: string; email: string; role: Role; partnerId: string | null; access?: Access }
export interface AccessRequest { company: string; jobTitle: string; note: string }
export interface PartnerManager { name: string; email: string; bookingUrl: string }
export interface Partner {
  id: string; name: string; bracket: Bracket; health: Health; commissionRate: 0.1 | 0.2;
  referralCommitment: string; nextStep: string; manager: PartnerManager; emailDomains: string[]; territory: Region;
}
export interface JourneyStep { stage: JourneyStage; reachedOn: string | null }
export interface Journey { current: JourneyStage; steps: JourneyStep[] }
export interface QuarterProgress { quarter: string; made: number; target: number; bracket: Bracket; bracketName: string }
export interface BankInScope { name: string; country: string; accounts: number; connectionType: ConnectionType }
export interface StageEvent { stage: ReferralStage; date: string }
export interface Referral {
  id: string; reference: string; customer: string; website: string; referredOn: string; referredBy: string;
  stage: ReferralStage; lastUpdate: string; expectedGoLive: string | null; erp: Erp;
  products: Product[]; banks: BankInScope[]; timeline: StageEvent[];
}
export interface ReferralFilters { stage?: ReferralStage | "all"; year?: number | "all"; search?: string }
export interface NewReferral {
  companyName: string; website: string; contactName: string; jobTitle: string; email: string; phone: string;
  country: string; erp: Erp; liveStatus: LiveStatus; products: Product[];
  banks: { name: string; country: string; accounts: number }[]; notes: string; sendSoR: boolean;
}
export interface Earnings { commissionRate: 0.1 | 0.2; referralCommitment: string }
export interface Statement { id: string; month: string; amount: number; currency: "GBP" | "USD" | "CAD"; url: string }
export interface Resource {
  id: string; title: string; type: ResourceType; erp: Erp[]; regions: Region[];
  thumbnailUrl: string; viewUrl: string; downloadUrl: string | null;
  /** Optional detail from the SharePoint catalogue. Older manifests may omit these. */
  description?: string; format?: ResourceFormat; updatedOn?: string; addedOn?: string; featured?: boolean; sizeBytes?: number;
  /** True when the file sits in SharePoint and is opened through the API (GET /resources/:id/link). */
  managed?: boolean;
}
export type ResourceLinkKind = "view" | "download";
/** Short-lived link the API mints for one user. embed=true means it can be shown in the portal's preview frame. */
export interface ResourceLink { url: string; embed: boolean }

// ---- enablement ----
export interface EnablementModule {
  id: string; step: number; title: string; summary: string; minutes: number;
  audience: "Everyone" | "Sales" | "Presales and consultants"; resources: Resource[];
}
export interface Enablement { modules: EnablementModule[]; completed: string[] }
export interface Agreement { status: AgreementStatus; signedOn: string | null; downloadUrl: string | null; commissionRate: 0.1 | 0.2; referralCommitment: string }
export type JobRole = "Partner lead" | "Sales" | "Presales" | "Consultant" | "Other";
export interface TeamMember { id: string; name: string; email: string; role: "Admin" | "Member"; jobRole: JobRole; lastSignIn: string | null }
export interface NewTeamMember { name: string; email: string; role: "Admin" | "Member"; jobRole: JobRole }
export interface NewsItem { id: string; title: string; summary: string; date: string; url: string }
export interface PartnerSummary { id: string; name: string; stage: JourneyStage; bracket: Bracket; health: Health; referralsThisQuarter: number }
export interface ChatMessage { id: string; from: "partner" | "yavrio"; author: string; text: string; sentAt: string }
export interface Impersonation { partnerId: string; partnerName: string; edit: boolean }

export type BipsActivity =
  | "agreement_signed" | "enabled" | "linkedin_announcement" | "first_referral" | "referral_received" | "case_study" | "processing_volume"
  | "streak_3" | "streak_6" | "streak_12" | "campaign_bonus";
export type ClaimableActivity = "linkedin_announcement" | "case_study";
export interface BipsEvent { id: string; activity: BipsActivity; bips: number; date: string; note: string; status: "Awarded" | "Pending" | "Declined"; url?: string; referralId?: string; memberName?: string | undefined; boosted?: boolean }
export interface Redemption { id: string; rewardId: string; rewardName: string; bips: number; date: string; status: "Requested" | "Fulfilled" }
export interface BipsLedger { events: BipsEvent[]; redemptions: Redemption[] }
export type FeedbackKind = "Deal not going ahead" | "Timing has changed" | "New contact" | "Other";
export interface ReferralFeedback { id: string; referralId: string; reference: string; customer: string; kind: FeedbackKind; text: string; author: string; date: string }
export interface AdminFeedback extends ReferralFeedback { partnerId: string; partnerName: string }
export interface ChatThread { partnerId: string; partnerName: string; last: ChatMessage | null; awaitingReply: boolean }
export interface AdminClaim extends BipsEvent { partnerId: string; partnerName: string }
export interface AdminRedemption extends Redemption { partnerId: string; partnerName: string }

// ---- momentum, streak, campaigns, book ----
export type StreakMonthState = "made" | "missed" | "frozen" | "current";
export interface StreakMonth { month: string; state: StreakMonthState; made: boolean }
export interface Streak { count: number; months: StreakMonth[]; freezesLeft: number; freezesPerYear: number }
export interface Momentum {
  quarter: string;
  refer: { made: number; target: number };
  activate: { made: number; target: number };
  grow: { volume: number; goal: number; currency: "GBP" | "USD" | "CAD" };
  referralMonths: string[]; // YYYY-MM of every referral, for the streak
}
export type StreakBips = Record<3 | 6 | 12, number>;
export type CampaignEligibility =
  | { kind: "all" } | { kind: "bracket"; brackets: Bracket[] } | { kind: "territory"; territories: Region[] } | { kind: "partners"; partnerIds: string[] };
export type CampaignBoost = { kind: "multiplier"; factor: number } | { kind: "bonus"; mission: string; bips: number };
export interface Campaign { id: string; name: string; description: string; start: string; end: string; eligibility: CampaignEligibility; boost: CampaignBoost }
export interface Book { currency: "GBP" | "USD" | "CAD"; annual: number; history: { month: string; annual: number }[]; perCustomerAnnual: number; liveCustomers: number }
