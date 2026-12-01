// The single data service. Components never call fetch. Swap the real API in here only.
import type {
  Agreement, ChatMessage, Earnings, Impersonation, Journey, Me, NewReferral, NewsItem, Partner, PartnerSummary,
  QuarterProgress, Referral, ReferralFilters, Resource, Statement, TeamMember, Bracket,
  AccessRequest, Enablement, ResourceLink, ResourceLinkKind,
  Book, Campaign, Momentum, NewTeamMember, StreakBips, AdminClaim, AdminFeedback, AdminRedemption, BipsLedger, ChatThread, ClaimableActivity, FeedbackKind, ReferralFeedback,
} from "@/types/portal";
import { createMockDb } from "./mockData";
import { ACTIVITIES, REWARDS } from "@/config/bips";
import { canRedeem } from "@/lib/bips";
import { boostReferral, isActive, isEligible } from "@/lib/campaigns";
import { computeStreak } from "@/lib/streak";
import { buildBook } from "@/lib/book";
import { TEAM_CAP } from "@/config/team";

export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

/** target = referrals per quarter, activate = referred customers going live per quarter. */
export const BRACKETS: Record<Bracket, { name: string; target: number; activate: number }> = {
  A: { name: "A Boutique", target: 2, activate: 1 }, B: { name: "B Small", target: 3, activate: 1 }, C: { name: "C Mid", target: 6, activate: 2 },
  D: { name: "D Large", target: 9, activate: 3 }, E: { name: "E Enterprise", target: 12, activate: 4 },
};

/** Error safe to show to users. Raw API errors never reach the UI. */
export class PortalError extends Error {}
export function friendlyMessage(e: unknown): string {
  return e instanceof PortalError ? e.message : "Something went wrong. Please try again in a moment.";
}

// ---- session ----
let tokenProvider: () => Promise<string | null> = async () => null;
let me: Me | null = null;
let impersonation: Impersonation | null = null;
export const session = {
  setTokenProvider(fn: () => Promise<string | null>) { tokenProvider = fn; },
  setMe(m: Me | null) { me = m; impersonation = null; },
  getImpersonation: () => impersonation,
  setImpersonation(i: Impersonation | null) { impersonation = i; },
};

function partnerId(): string {
  const id = impersonation?.partnerId ?? me?.partnerId;
  if (!id) throw new PortalError("Choose a partner to view first.");
  return id;
}
function assertCanWrite() {
  if (me?.role === "yavrio_staff" && impersonation && !impersonation.edit)
    throw new PortalError("You are viewing in read-only mode. Choose Edit to make changes.");
}
function assertStaff() {
  if (me?.role !== "yavrio_staff") throw new PortalError("You do not have access to this page.");
}

// ---- transport ----
async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await tokenProvider();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        // x-portal-authorization too: Azure Static Web Apps may reserve Authorization for its own sign-in.
        ...(token ? { authorization: `Bearer ${token}`, "x-portal-authorization": `Bearer ${token}` } : {}),
        ...(impersonation ? { "x-act-as-partner": impersonation.partnerId } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new PortalError("We could not reach Yavrio. Check your connection and try again.");
  }
  if (res.status === 401) throw new PortalError("Your session has ended. Please sign in again.");
  if (res.status === 403) throw new PortalError("You do not have access to this.");
  if (res.status === 404) throw new PortalError("We could not find that.");
  if (!res.ok) throw new PortalError("Something went wrong. Please try again in a moment.");
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
const post = <T>(path: string, body?: unknown) => http<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });

// ---- mock ----
let db: ReturnType<typeof createMockDb> | null = null;
const mock = () => (db ??= createMockDb());
const delay = <T = void>(v: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms));
const currentPartner = () => {
  const p = mock().partners.find((x) => x.id === partnerId());
  if (!p) throw new PortalError("We could not find that.");
  return p;
};
const quarterStart = (d = new Date()) => new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
const norm = (s: string) => s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[^a-z0-9]/g, "");

const ledger = () => (mock().bips[partnerId()] ??= { events: [], redemptions: [] });
const partnerName = (id: string) => mock().partners.find((p) => p.id === id)?.name ?? "Unknown partner";
const findLedgerItem = <K extends "events" | "redemptions">(pid: string, k: K, id: string) => {
  const item = (mock().bips[pid]?.[k] as { id: string }[] | undefined)?.find((x) => x.id === id);
  if (!item) throw new PortalError("We could not find that.");
  return item as BipsLedger[K][number];
};

const activeCampaigns = () => { const p = currentPartner(); return mock().campaigns.filter((c) => isActive(c) && isEligible(c, p)); };

const mockDevices = new Map<string, { userId: string; sub: PushSubscriptionJSON }>();
const mockApi = {
  getMe: () => delay(me!),
  getPartner: () => delay(currentPartner()),
  getJourney: (): Promise<Journey> =>
    delay(mock().journeys[partnerId()] ?? { current: "Potential", steps: (["Potential", "Signed", "Enabled", "Referral received", "Activated", "Consistent"] as const).map((stage, i) => ({ stage, reachedOn: i === 0 ? "2026-06-01" : null })) }),
  getQuarterProgress: (): Promise<QuarterProgress> => {
    const p = currentPartner();
    const start = quarterStart();
    const made = (mock().referrals[p.id] ?? []).filter((r) => new Date(r.referredOn) >= start).length;
    const q = `Q${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`;
    return delay({ quarter: q, made, target: BRACKETS[p.bracket].target, bracket: p.bracket, bracketName: BRACKETS[p.bracket].name });
  },
  getReferrals: (f: ReferralFilters = {}): Promise<Referral[]> => {
    const s = f.search?.trim().toLowerCase();
    return delay((mock().referrals[partnerId()] ?? []).filter((r) =>
      (!f.stage || f.stage === "all" || r.stage === f.stage) &&
      (!f.year || f.year === "all" || new Date(r.referredOn).getFullYear() === f.year) &&
      (!s || [r.customer, r.referredBy, r.reference].some((v) => v.toLowerCase().includes(s))),
    ).sort((a, b) => b.referredOn.localeCompare(a.referredOn)));
  },
  getReferral: (id: string) => {
    const r = (mock().referrals[partnerId()] ?? []).find((x) => x.id === id);
    if (!r) return Promise.reject(new PortalError("We could not find that referral."));
    return delay(r);
  },
  // Checks across all partners, but only ever returns a boolean.
  checkDuplicate: (name: string, website: string) => {
    const n = norm(name), w = norm(website);
    const hit = Object.values(mock().referrals).flat().some((r) => (n && norm(r.customer) === n) || (w && norm(r.website) === w));
    return delay({ duplicate: hit });
  },
  createReferral: (p: NewReferral) => {
    assertCanWrite();
    const list = (mock().referrals[partnerId()] ??= []);
    const today = new Date().toISOString().slice(0, 10);
    const ref: Referral = {
      id: `r-${Date.now()}`, reference: `YAV-${2400 + Object.values(mock().referrals).flat().length}`,
      customer: p.companyName, website: p.website, referredOn: today, referredBy: me?.name ?? "You", stage: "Referred" as const,
      lastUpdate: today, expectedGoLive: null, erp: p.erp, products: p.products,
      banks: p.banks.map((b) => ({ ...b, connectionType: "Open Banking" as const })), timeline: [{ stage: "Referred", date: today }],
    };
    list.push(ref);
    const led = ledger();
    const who = me?.name;
    if (!led.events.some((e) => e.activity === "first_referral"))
      led.events.push({ id: `b-${Date.now()}f`, activity: "first_referral", bips: ACTIVITIES.first_referral.bips, date: today, note: ref.customer, referralId: ref.id, status: "Awarded", memberName: who });
    const boost = boostReferral(ACTIVITIES.referral_received.bips, activeCampaigns());
    led.events.push({ id: `b-${Date.now()}`, activity: "referral_received", ...boost, date: today, note: ref.customer, referralId: ref.id, status: "Awarded", memberName: who });
    // Streak milestones: award once per milestone per streak run.
    const st = computeStreak(list.map((r) => r.referredOn.slice(0, 7)));
    const runStart = new Date(new Date().getFullYear(), new Date().getMonth() - st.count + 1, 1).toISOString().slice(0, 10);
    for (const m of [3, 6, 12] as const) {
      const act = `streak_${m}` as const;
      if (st.count >= m && !led.events.some((e) => e.activity === act && e.date >= runStart))
        led.events.push({ id: `b-${Date.now()}s${m}`, activity: act, bips: mock().streakBips[m], date: today, note: `${m} months in a row`, status: "Awarded" });
    }
    return delay({ reference: ref.reference }, 600);
  },
  getEarnings: (): Promise<Earnings> => { const p = currentPartner(); return delay({ commissionRate: p.commissionRate, referralCommitment: p.referralCommitment }); },
  getStatements: (): Promise<Statement[]> => delay(mock().statements[partnerId()] ?? []),
  getResources: (): Promise<Resource[]> => delay(mock().resources),
  /** Real API mints a short-lived SharePoint link per user. The demo has no files attached. */
  getResourceLink: (id: string, kind: ResourceLinkKind): Promise<ResourceLink> => {
    const r = mock().resources.find((x) => x.id === id);
    if (!r) return Promise.reject(new PortalError("We could not find that."));
    if (r.viewUrl && kind === "view") return delay({ url: r.viewUrl, embed: false }, 150);
    return Promise.reject(new PortalError("This is the demo, so files are not attached. Once the portal is connected to SharePoint this opens the real file."));
  },
  getEnablement: (): Promise<Enablement> => delay({ modules: mock().modules, completed: [...(mock().enablement[me!.id] ?? [])] }),
  setModuleComplete: (moduleId: string, done: boolean) => {
    const list = (mock().enablement[me!.id] ??= []);
    const next = done ? [...new Set([...list, moduleId])] : list.filter((m) => m !== moduleId);
    mock().enablement[me!.id] = next;
    return delay<void>(undefined, 200);
  },
  requestAccess: (r: AccessRequest) => {
    mock().accessRequests.push({ userId: me!.id, ...r, date: new Date().toISOString() });
    if (me) me.access = "requested";
    return delay<void>(undefined, 500);
  },
  getAgreement: (): Promise<Agreement> => {
    const p = currentPartner();
    return delay(mock().agreements[p.id] ?? { status: "Sent for signature", signedOn: null, downloadUrl: null, commissionRate: p.commissionRate, referralCommitment: p.referralCommitment });
  },
  getTeam: (): Promise<TeamMember[]> => delay(mock().team[partnerId()] ?? []),
  inviteUser: ({ email, role, name, jobRole }: NewTeamMember) => {
    assertCanWrite();
    if ((mock().team[partnerId()] ?? []).length >= TEAM_CAP)
      return Promise.reject(new PortalError(`Your team is full. You can have up to ${TEAM_CAP} people. Remove someone to make room.`));
    const domain = email.split("@")[1]?.toLowerCase();
    if (!domain || !currentPartner().emailDomains.includes(domain))
      return Promise.reject(new PortalError("Invites only work for email addresses at your firm."));
    const list = (mock().team[partnerId()] ??= []);
    if (list.some((m) => m.email.toLowerCase() === email.toLowerCase())) return Promise.reject(new PortalError("This person is already on your team."));
    list.push({ id: `u-${Date.now()}`, name: name.trim() || (email.split("@")[0] ?? email), email, role, jobRole, lastSignIn: null });
    return delay<void>(undefined);
  },
  removeUser: (id: string) => {
    assertCanWrite();
    const t = mock().team[partnerId()] ?? [];
    mock().team[partnerId()] = t.filter((m) => m.id !== id);
    return delay<void>(undefined);
  },
  getNews: (): Promise<NewsItem[]> => delay(mock().news),
  getMomentum: (): Promise<Momentum> => {
    const p = currentPartner(); const start = quarterStart(); const iso = start.toISOString().slice(0, 10);
    const refs = mock().referrals[p.id] ?? [];
    const g = mock().growth[p.id] ?? { volume: 0, goal: 1_000_000 };
    return delay({
      quarter: `Q${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`,
      refer: { made: refs.filter((r) => new Date(r.referredOn) >= start).length, target: BRACKETS[p.bracket].target },
      activate: { made: refs.filter((r) => r.timeline.some((t) => t.stage === "Live" && t.date >= iso)).length, target: BRACKETS[p.bracket].activate },
      grow: { volume: g.volume, goal: g.goal, currency: "GBP" },
      referralMonths: [...new Set(refs.map((r) => r.referredOn.slice(0, 7)))],
    });
  },
  getStreakBips: (): Promise<StreakBips> => delay(mock().streakBips),
  getCampaigns: (): Promise<Campaign[]> => delay(activeCampaigns()),
  getBook: (): Promise<Book> => { const p = currentPartner(); return delay(buildBook(mock().referrals[p.id] ?? [], p.commissionRate)); },
  adminSetStreakBips: (v: StreakBips) => { assertStaff(); mock().streakBips = { ...v }; return delay<void>(undefined); },
  adminCampaigns: (): Promise<Campaign[]> => { assertStaff(); return delay(mock().campaigns); },
  adminSaveCampaign: (c: Campaign) => {
    assertStaff(); const l = mock().campaigns; const i = l.findIndex((x) => x.id === c.id);
    if (i >= 0) l[i] = c; else l.unshift(c); return delay<void>(undefined);
  },
  adminDeleteCampaign: (id: string) => { assertStaff(); const d = mock(); d.campaigns = d.campaigns.filter((c) => c.id !== id); return delay<void>(undefined); },
  getMessages: (): Promise<ChatMessage[]> => delay([...(mock().chats[partnerId()] ?? [])]),
  sendMessage: (text: string) => {
    const p = currentPartner();
    const list = (mock().chats[p.id] ??= []);
    list.push({ id: `c-${Date.now()}`, from: "partner", author: me?.name ?? "You", text, sentAt: new Date().toISOString() });
    return delay<void>(undefined);
  },
  /** Saves this phone so Azure can alert the signed-in person when a message arrives for them. */
  savePushDevice: (sub: PushSubscriptionJSON) => { mockDevices.set(sub.endpoint ?? "local", { userId: me?.id ?? "", sub }); return delay<void>(undefined, 150); },
  removePushDevice: (endpoint: string) => { mockDevices.delete(endpoint); return delay<void>(undefined, 150); },
  getReferralFeedback: (referralId: string): Promise<ReferralFeedback[]> =>
    delay((mock().feedback[partnerId()] ?? []).filter((f) => f.referralId === referralId)),
  sendReferralFeedback: (referralId: string, kind: FeedbackKind, text: string) => {
    assertCanWrite();
    const r = (mock().referrals[partnerId()] ?? []).find((x) => x.id === referralId);
    if (!r) return Promise.reject(new PortalError("We could not find that referral."));
    (mock().feedback[partnerId()] ??= []).unshift({ id: `f-${Date.now()}`, referralId, reference: r.reference, customer: r.customer, kind, text, author: me?.name ?? "You", date: new Date().toISOString().slice(0, 10) });
    return delay<void>(undefined);
  },
  getBips: (): Promise<BipsLedger> => delay(ledger()),
  claimBips: (activity: ClaimableActivity, url: string, note: string) => {
    assertCanWrite();
    const l = ledger(); const a = ACTIVITIES[activity];
    if (a.once && l.events.some((e) => e.activity === activity && e.status !== "Declined"))
      return Promise.reject(new PortalError("You have already claimed this one."));
    l.events.push({ id: `b-${Date.now()}`, activity, bips: a.bips, date: new Date().toISOString().slice(0, 10), note: note || a.label, status: "Pending", url });
    return delay<void>(undefined);
  },
  /** Real API emails hello@yavr.io with the chosen customer. */
  requestCaseStudy: (referralId: string, note: string) => {
    assertCanWrite();
    const r = (mock().referrals[partnerId()] ?? []).find((x) => x.id === referralId);
    if (!r) return Promise.reject(new PortalError("We could not find that customer."));
    ledger().events.push({ id: `b-${Date.now()}`, activity: "case_study", bips: ACTIVITIES.case_study.bips, date: new Date().toISOString().slice(0, 10), note: `Case study request: ${r.customer}${note ? `. ${note}` : ""}`, status: "Pending" });
    return delay<void>(undefined);
  },
  redeemReward: (rewardId: string) => {
    assertCanWrite();
    const reward = REWARDS.find((r) => r.id === rewardId);
    if (!reward) return Promise.reject(new PortalError("We could not find that Bip Reward."));
    const l = ledger();
    if (!canRedeem(l, reward)) return Promise.reject(new PortalError("You do not have enough Bips for this yet."));
    l.redemptions.push({ id: `x-${Date.now()}`, rewardId, rewardName: reward.name, bips: reward.bips, date: new Date().toISOString().slice(0, 10), status: "Requested" });
    return delay<void>(undefined);
  },
  adminThreads: (): Promise<ChatThread[]> => {
    assertStaff();
    return delay(mock().partners.map((p) => {
      const m = mock().chats[p.id] ?? []; const last = m[m.length - 1] ?? null;
      return { partnerId: p.id, partnerName: p.name, last, awaitingReply: last?.from === "partner" };
    }).sort((a, b) => Number(b.awaitingReply) - Number(a.awaitingReply) || (b.last?.sentAt ?? "").localeCompare(a.last?.sentAt ?? "")));
  },
  adminMessages: (pid: string): Promise<ChatMessage[]> => { assertStaff(); return delay([...(mock().chats[pid] ?? [])], 150); },
  adminReply: (pid: string, text: string) => {
    assertStaff();
    (mock().chats[pid] ??= []).push({ id: `c-${Date.now()}`, from: "yavrio", author: me?.name ?? "Yavrio", text, sentAt: new Date().toISOString() });
    return delay<void>(undefined);
  },
  adminFeedback: (): Promise<AdminFeedback[]> => {
    assertStaff();
    return delay(Object.entries(mock().feedback).flatMap(([pid, l]) => l.map((f) => ({ ...f, partnerId: pid, partnerName: partnerName(pid) }))).sort((a, b) => b.date.localeCompare(a.date)));
  },
  adminBipsQueue: (): Promise<{ claims: AdminClaim[]; redemptions: AdminRedemption[] }> => {
    assertStaff();
    const all = Object.entries(mock().bips);
    return delay({
      claims: all.flatMap(([pid, l]) => l.events.filter((e) => e.status === "Pending").map((e) => ({ ...e, partnerId: pid, partnerName: partnerName(pid) }))),
      redemptions: all.flatMap(([pid, l]) => l.redemptions.filter((r) => r.status === "Requested").map((r) => ({ ...r, partnerId: pid, partnerName: partnerName(pid) }))),
    });
  },
  adminDecideClaim: (pid: string, id: string, approve: boolean) => {
    assertStaff(); findLedgerItem(pid, "events", id).status = approve ? "Awarded" : "Declined"; return delay<void>(undefined);
  },
  adminFulfilRedemption: (pid: string, id: string) => {
    assertStaff(); findLedgerItem(pid, "redemptions", id).status = "Fulfilled"; return delay<void>(undefined);
  },
  adminListPartners: (): Promise<PartnerSummary[]> => { assertStaff(); return delay(mock().summaries()); },
  adminImpersonate: (id: string) => {
    assertStaff();
    const p = mock().partners.find((x) => x.id === id);
    if (!p) return Promise.reject(new PortalError("We could not find that partner."));
    return delay({ partnerId: p.id, partnerName: p.name });
  },
  adminUpdateNextStep: (pid: string, text: string) => {
    assertStaff(); const p = mock().partners.find((x) => x.id === pid);
    if (!p) return Promise.reject(new PortalError("We could not find that partner."));
    p.nextStep = text; return delay<void>(undefined);
  },
  adminGetNextStep: (pid: string) => { assertStaff(); return delay(mock().partners.find((x) => x.id === pid)?.nextStep ?? ""); },
  adminSaveNews: (item: NewsItem) => {
    assertStaff(); const n = mock().news; const i = n.findIndex((x) => x.id === item.id);
    if (i >= 0) n[i] = item; else n.unshift(item); return delay<void>(undefined);
  },
  adminDeleteNews: (id: string) => { assertStaff(); const d = mock(); d.news = d.news.filter((x) => x.id !== id); return delay<void>(undefined); },
  adminSaveResource: (item: Resource) => {
    assertStaff(); const n = mock().resources; const i = n.findIndex((x) => x.id === item.id);
    if (i >= 0) n[i] = item; else n.unshift(item); return delay<void>(undefined);
  },
  adminDeleteResource: (id: string) => { assertStaff(); const d = mock(); d.resources = d.resources.filter((x) => x.id !== id); return delay<void>(undefined); },
};

const realApi: typeof mockApi = {
  getMe: () => http<Me>("/me"),
  getPartner: () => http<Partner>("/partner"),
  getJourney: () => http<Journey>("/partner/journey"),
  getQuarterProgress: () => http<QuarterProgress>("/partner/quarter-progress"),
  getReferrals: (f = {}) => http<Referral[]>(`/referrals?${new URLSearchParams(Object.entries(f).filter(([, v]) => v != null && v !== "all").map(([k, v]) => [k, String(v)]))}`),
  getReferral: (id) => http<Referral>(`/referrals/${encodeURIComponent(id)}`),
  checkDuplicate: (name, website) => post<{ duplicate: boolean }>("/referrals/check-duplicate", { name, website }),
  createReferral: (p) => { assertCanWrite(); return post<{ reference: string }>("/referrals", p); },
  getEarnings: () => http<Earnings>("/earnings"),
  getStatements: () => http<Statement[]>("/earnings/statements"),
  getResources: () => http<Resource[]>("/resources/manifest"),
  getResourceLink: (id, kind) => http<ResourceLink>(`/resources/${encodeURIComponent(id)}/link?kind=${kind}`),
  getEnablement: () => http<Enablement>("/enablement"),
  setModuleComplete: (moduleId, done) => http<void>(`/enablement/${encodeURIComponent(moduleId)}/complete`, { method: done ? "PUT" : "DELETE" }),
  requestAccess: (r) => post<void>("/access-requests", r),
  getAgreement: () => http<Agreement>("/agreement"),
  getTeam: () => http<TeamMember[]>("/team"),
  inviteUser: (m) => { assertCanWrite(); return post<void>("/team/invites", m); },
  removeUser: (id) => { assertCanWrite(); return http<void>(`/team/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  getNews: () => http<NewsItem[]>("/news"),
  getMomentum: () => http<Momentum>("/partner/momentum"),
  getStreakBips: () => http<StreakBips>("/bips/streak-values"),
  getCampaigns: () => http<Campaign[]>("/campaigns/active"),
  getBook: () => http<Book>("/earnings/book"),
  adminSetStreakBips: (v) => http<void>("/admin/bips/streak-values", { method: "PUT", body: JSON.stringify(v) }),
  adminCampaigns: () => http<Campaign[]>("/admin/campaigns"),
  adminSaveCampaign: (c) => http<void>(`/admin/campaigns/${encodeURIComponent(c.id)}`, { method: "PUT", body: JSON.stringify(c) }),
  adminDeleteCampaign: (id) => http<void>(`/admin/campaigns/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getMessages: () => http<ChatMessage[]>("/messages"),
  sendMessage: (text) => post<void>("/messages", { text }),
  savePushDevice: (sub) => post<void>("/notifications/devices", sub),
  removePushDevice: (endpoint) => post<void>("/notifications/devices/remove", { endpoint }),
  getReferralFeedback: (id) => http<ReferralFeedback[]>(`/referrals/${encodeURIComponent(id)}/feedback`),
  sendReferralFeedback: (id, kind, text) => { assertCanWrite(); return post<void>(`/referrals/${encodeURIComponent(id)}/feedback`, { kind, text }); },
  getBips: () => http<BipsLedger>("/bips"),
  claimBips: (activity, url, note) => { assertCanWrite(); return post<void>("/bips/claims", { activity, url, note }); },
  requestCaseStudy: (referralId, note) => { assertCanWrite(); return post<void>("/case-study-requests", { referralId, note }); },
  redeemReward: (rewardId) => { assertCanWrite(); return post<void>("/bips/redemptions", { rewardId }); },
  adminThreads: () => http<ChatThread[]>("/admin/messages"),
  adminMessages: (pid) => http<ChatMessage[]>(`/admin/messages/${encodeURIComponent(pid)}`),
  adminReply: (pid, text) => post<void>(`/admin/messages/${encodeURIComponent(pid)}`, { text }),
  adminFeedback: () => http<AdminFeedback[]>("/admin/feedback"),
  adminBipsQueue: () => http<{ claims: AdminClaim[]; redemptions: AdminRedemption[] }>("/admin/bips/queue"),
  adminDecideClaim: (pid, id, approve) => post<void>(`/admin/partners/${encodeURIComponent(pid)}/bips/claims/${encodeURIComponent(id)}`, { approve }),
  adminFulfilRedemption: (pid, id) => post<void>(`/admin/partners/${encodeURIComponent(pid)}/bips/redemptions/${encodeURIComponent(id)}/fulfil`),
  adminListPartners: () => http<PartnerSummary[]>("/admin/partners"),
  adminImpersonate: (id) => post<{ partnerId: string; partnerName: string }>(`/admin/partners/${encodeURIComponent(id)}/impersonate`),
  adminUpdateNextStep: (pid, text) => http<void>(`/admin/partners/${encodeURIComponent(pid)}/next-step`, { method: "PUT", body: JSON.stringify({ text }) }),
  adminGetNextStep: (pid) => http<string>(`/admin/partners/${encodeURIComponent(pid)}/next-step`),
  adminSaveNews: (item) => http<void>(`/admin/news/${encodeURIComponent(item.id)}`, { method: "PUT", body: JSON.stringify(item) }),
  adminDeleteNews: (id) => http<void>(`/admin/news/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminSaveResource: (item) => http<void>(`/admin/resources/${encodeURIComponent(item.id)}`, { method: "PUT", body: JSON.stringify(item) }),
  adminDeleteResource: (id) => http<void>(`/admin/resources/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export const portalApi = USE_MOCKS ? mockApi : realApi;
