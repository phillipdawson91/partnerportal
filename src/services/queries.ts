import { queryOptions } from "@tanstack/react-query";
import { portalApi } from "./portalApi";
import type { ReferralFilters } from "@/types/portal";

// Query keys include the acting partner so impersonation never shows cached data from another firm.
export const q = {
  partner: (pid: string) => queryOptions({ queryKey: ["partner", pid], queryFn: portalApi.getPartner }),
  journey: (pid: string) => queryOptions({ queryKey: ["journey", pid], queryFn: portalApi.getJourney }),
  quarter: (pid: string) => queryOptions({ queryKey: ["quarter", pid], queryFn: portalApi.getQuarterProgress }),
  referrals: (pid: string, f: ReferralFilters) => queryOptions({ queryKey: ["referrals", pid, f], queryFn: () => portalApi.getReferrals(f) }),
  referral: (pid: string, id: string) => queryOptions({ queryKey: ["referral", pid, id], queryFn: () => portalApi.getReferral(id) }),
  earnings: (pid: string) => queryOptions({ queryKey: ["earnings", pid], queryFn: portalApi.getEarnings }),
  statements: (pid: string) => queryOptions({ queryKey: ["statements", pid], queryFn: portalApi.getStatements }),
  resources: () => queryOptions({ queryKey: ["resources"], queryFn: portalApi.getResources, staleTime: 5 * 60_000 }),
  // Progress is per signed-in person, not per partner, so impersonation does not change it.
  enablement: (userId: string) => queryOptions({ queryKey: ["enablement", userId], queryFn: portalApi.getEnablement }),
  agreement: (pid: string) => queryOptions({ queryKey: ["agreement", pid], queryFn: portalApi.getAgreement }),
  team: (pid: string) => queryOptions({ queryKey: ["team", pid], queryFn: portalApi.getTeam }),
  momentum: (pid: string) => queryOptions({ queryKey: ["momentum", pid], queryFn: portalApi.getMomentum }),
  streakBips: () => queryOptions({ queryKey: ["streakBips"], queryFn: portalApi.getStreakBips }),
  campaigns: (pid: string) => queryOptions({ queryKey: ["campaigns", pid], queryFn: portalApi.getCampaigns }),
  book: (pid: string) => queryOptions({ queryKey: ["book", pid], queryFn: portalApi.getBook }),
  adminCampaigns: () => queryOptions({ queryKey: ["admin", "campaigns"], queryFn: portalApi.adminCampaigns }),
  news: () => queryOptions({ queryKey: ["news"], queryFn: portalApi.getNews }),
  messages: (pid: string) => queryOptions({ queryKey: ["messages", pid], queryFn: portalApi.getMessages, refetchInterval: 3000 }),
  bips: (pid: string) => queryOptions({ queryKey: ["bips", pid], queryFn: portalApi.getBips }),
  referralFeedback: (pid: string, id: string) => queryOptions({ queryKey: ["feedback", pid, id], queryFn: () => portalApi.getReferralFeedback(id) }),
  adminThreads: () => queryOptions({ queryKey: ["admin", "threads"], queryFn: portalApi.adminThreads, refetchInterval: 5000 }),
  adminMessages: (pid: string) => queryOptions({ queryKey: ["admin", "messages", pid], queryFn: () => portalApi.adminMessages(pid), refetchInterval: 3000 }),
  adminFeedback: () => queryOptions({ queryKey: ["admin", "feedback"], queryFn: portalApi.adminFeedback }),
  adminBipsQueue: () => queryOptions({ queryKey: ["admin", "bipsQueue"], queryFn: portalApi.adminBipsQueue }),
  adminPartners: () => queryOptions({ queryKey: ["admin", "partners"], queryFn: portalApi.adminListPartners }),
};
