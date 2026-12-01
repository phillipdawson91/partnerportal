# Microsoft API contract

The exact types are `src/types/portal.ts`; the canonical service is `src/services/portalApi.ts`. The code below is copied from its real API mapping, preserving endpoint paths, HTTP methods and body shapes. Generic return types define the expected JSON responses. Successful void responses can use HTTP 204.

## Transport and trust
Base URL is VITE_API_BASE_URL. Client adds `content-type: application/json` and bearer access token when available. Staff impersonation adds `x-act-as-partner`; the server must verify staff role and permitted write mode instead of trusting this header. Do not let partner callers select another partner through a URL/header/body. Verify resource ownership for every referral/claim/thread/id and never expose another partner's names, errors or counts. Duplicate checks return only `{duplicate:boolean}`.
Errors are sanitised in the client: 401 session ended, 403 no access, 404 not found, generic network/server errors. Never return private raw backend errors to UI. The client alone does not enforce production permissions.

## Exact endpoint inventory
```ts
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

```

## Messaging and phone alerts
1. Partner POST /messages stores sender identity from the verified session and partner from membership, resolves CRM owner and notifies that owner's registered devices/email/Teams using Azure.
2. Staff POST /admin/messages/:partnerId verifies staff, stores reply and alerts the appropriate partner users.
3. POST /notifications/devices receives PushSubscriptionJSON directly (endpoint, keys and expiry where supplied). Bind it to the authenticated user and their permitted role/partner context, never to an arbitrary user id from the browser.
4. POST /notifications/devices/remove receives `{endpoint}`; remove only an authorised registration.
5. Send Web Push JSON `{title,body,url,tag}`. The notification worker consumes these names. Use `src/lib/push.ts` for message formatting and links.

Example owner alert (illustrative, not a sent notification):
```json
{"title":"Emma Hughes, Northwind Dynamics Ltd","body":"Could we book a call about Alpine Ski House?","url":"/admin?tab=inbox&partner=p-northwind","tag":"chat-p-northwind"}
```
Partner reply target is `/home?chat=open`. Staff target is `/admin?tab=inbox&partner=<URL-encoded-partner-id>`. Message title includes author and firm; preview limited to 120 characters. Clicking a notification focuses/navigates an existing same-origin window or opens one; cross-origin targets fall back to Home. Route access still requires proper sign-in. Verify cold-launch/signed-out deep links in production because a post-login redirect can lose query parameters; do not treat the link unit tests as proof of that flow.

Store private VAPID credentials, Graph/email credentials and webhook secrets only in Azure's secret configuration. Never export or put them into VITE_ variables.

## Added for the collateral launch (implemented in `api/`)
```ts
getResourceLink: (id, kind) => http<ResourceLink>(`/resources/${id}/link?kind=${kind}`), // {url, embed}; catalogue ids only; logs resource_opened
getEnablement: () => http<Enablement>("/enablement"),                                // {modules, completed} for the signed-in person
setModuleComplete: (moduleId, done) => http<void>(`/enablement/${moduleId}/complete`, { method: done ? "PUT" : "DELETE" }),
requestAccess: (r) => post<void>("/access-requests", r),                              // {company, jobTitle, note}; creates a Pending row in SharePoint
```
`GET /me` also returns `access: "active" | "none" | "requested"`. Partner membership is decided by the caller's Entra tenant id against the Portal Partners list. The client sends the token in both `Authorization` and `x-portal-authorization` because Static Web Apps may reserve `Authorization`.
