# Product specifications and rules

## Purpose and access
Yavrio embeds banking and payments in Microsoft Dynamics Business Central and Finance & Operations. Partners refer customers and earn recurring commission. Partner admins/members see only their firm's data. Yavrio staff see partner records and can view as a partner, with read-only and edit modes. The identity/role/partner association must be determined by the trusted Microsoft API.

## Pages and workflows
- `/`: work-account sign-in and mock staff sign-in. Redirects partners to Home and staff to Back office.
- `/home`: one quarterly focal point with layered logo progress for Refer, Activate and Grow, one next best action, slim journey indicator, compact monthly streak, Bips jar/progress, manager and news; eligible campaign banner.
- `/journey`: current mission and six expandable levels. Expanding a level reveals its full description, mission and rewards without clipping. Multiple levels can be expanded.
- "Refer a customer" is an external sidebar link that opens the Statement of Requirements in a new tab. It never highlights as an internal active page. `/refer` redirects to that external URL; do not restore an in-app referral form.
- `/referrals`: own firm's referrals, stage/year/search filtering, mobile cards and desktop table, detail/timeline, customer Bips and feedback such as a deal not going ahead, new contact or changed timing.
- `/earnings`: commission/referral commitment, estimated annual "Your book" and sparkline, additional-live-customer estimate, UK/US/Canada pricing estimator and monthly statement links.
- `/reports`: deal trajectory across six quarters, quarterly referrals/sold/lost, win rate and product-family charts/table.
- `/rewards`: pooled Bips balance, jar/progress, earning missions and "What's a Bip?" explainer, catalogue, claims, redemptions/history and eligible campaigns. LinkedIn claim accepts a post link. Case study opens a customer selector and sends a request with optional note through the API, intended to email hello@yavr.io.
- `/resources`: product/sales info, interactive demos, how-to guides, pricing and brand assets; filters by Dynamics product and region, with thumbnails and view/download links.
- `/agreement`: signature status, commission/commitment and agreement download.
- `/team`: up to 10 members, name/role/job role/initials, firm-domain invites/removal where permitted and team activity. No leaderboard, ranking or per-person counts.
- `/help`: partner guidance, manager contact and call booking.
- `/admin`: staff partner list/filtering, view-as-partner, next steps, messages/replies, referral feedback, Bips claim decisions/redemption fulfilment, campaign/streak values, news and resource administration.
- Floating "Message us" opens the partner conversation; staff reply in Back office Messages. Conversation belongs to the partner and CRM owner of record.

## Journey levels
1. Potential: sign agreement to reach Signed. 1,000 Bips.
2. Signed: onboarding, portal access and announcement to reach Enabled. Enablement 750; LinkedIn 500.
3. Enabled: first referral to reach Referral received. Referral 150 plus first-referral bonus 750.
4. Referral received: finish account mapping and agree referral commitment to reach Activated. Call booking is the next action.
5. Activated: three consecutive referral months to reach Consistent. Referral points and 3-month milestone.
6. Consistent: sustain referral streak and processing volume. 6/12-month milestones and volume points.

## Quarterly goals
Bracket referral targets: A=2, B=3, C=6, D=9, E=12. Activation targets: A=1, B=1, C=2, D=3, E=4. Refer is referrals received in the quarter; Activate counts customer Live events in the quarter; Grow displays processing volume against goal. Keep partnership journey Activated distinct from customer activation progress.

## Bips economy
Bips are pooled partner reward points, not money or an actual payment rate. Name comes from basis points: 0.01%, used in international payments and collections. Use "Bips" or "Bip Rewards".

| Activity | Bips | Rule |
|---|---:|---|
| Sign agreement | 1,000 | Once |
| Get enabled | 750 | Once |
| LinkedIn announcement | 500 | Once, reviewed claim |
| First referral bonus | 750 | Once, additional to referral |
| Referral received | 150 | Each referral |
| Case study push | 400 | Reviewed |
| Processing volume | 25 | Per £100,000 processed monthly |
| 3-month streak | 300 | Editable by staff |
| 6-month streak | 750 | Editable by staff |
| 12-month streak | 1,500 | Editable by staff |

Rewards: coffee £25=300 Bips; coffee up to £100=1,000; lunch with Yavrio=2,500; team spa/activity day=6,000; retreat=15,000. Awarded events count towards balance, pending/declined do not; requested and fulfilled redemptions deduct points. Do not spend beyond available balance. Preserve the catalogue/economy unless explicitly asked to change it.

Streak: consecutive calendar months with at least one referral; current month does not break it while in progress. One freeze per calendar year protects one missed month. The current calculation applies freezes automatically when connecting referral months. Three-month streak qualifies for Consistent, but real authoritative journey updates belong to Azure.

Campaigns: name/description/start/end, eligibility all/brackets/territories/specific partners, multiplier or bonus mission. Dates inclusive. Current referral multiplier calculation selects the highest multiplier, does not stack, and rounds Bips; earned boosted events have a tag. Bonus mission configuration exists but automatic completion/award is not implemented by `boostReferral`.

## Pricing and reporting
Commission rate is 10% or 20%.
Monthly tier account limits: 2, 6, 15, 25, unlimited. UK prices by tier: £79/149/299/599/999 (same for both connection types). US Open Banking: $59/189/399/849/1499; Enhanced Treasury Connection: $119/379/799/1699/2999. Canada Open Banking: CAD79/259/549/1159/2049; Enhanced Treasury Connection: CAD159/519/1099/2319/4099.
Add-ons UK/US/Canada: Full Treasury Management 2499/3749/5099; Magic Bank Rec 250/270/370; Direct Debit UK99 only. Card commission base is 0.3% of card volume, as one processing fee, not split pricing. Monthly partner estimate = (monthly subscription + add-ons + annual card volume ×0.003÷12) × commission rate. Annual = monthly ×12; 3/5-year figures are straight multiples, not forecasts.
"Your book" mock calculation uses current Live customers with Live timeline dates, UK Open Banking prices, account counts, no add-ons/card volume; history is an estimate, not an actual accounting ledger. Use the API for real statements/figures.
A deal is sold when its timeline first reaches Signed. Multi-family sold deals count in each applicable family, so totals across families can exceed total deals. Connectivity: Bank feeds/Bank reconciliation. AP: Payments/Payment approvals/Fraud. AR: Direct Debit/Card payments. Treasury: Treasury management. Win rate = sold÷(sold+closed lost), no rate when none decided.

## Mobile and moments
Home-screen web app, not native App Store/Google Play packages. iPhone Safari Share/Add to Home Screen; Android Chrome install/add to home screen depending on browser. Mobile bottom navigation: Home, Referrals, Bips, Journey, More. Chat sits above it; respect safe areas.
Full-screen celebration once per user/partner for level unlock, closed progress, streak milestone or newly affordable reward. One action, soft backdrop; level unlock badge generated as a PNG for LinkedIn. Restrained particles only for unlocks; reduced-motion respected. One-time flags use localStorage and may reset if browser data is cleared.

## Sample partner
Northwind Dynamics Ltd, partner admin Emma Hughes, bracket C, 10% commission, 6-referral commitment, journey level 4 (Referral received). Manager Samantha Felling, samantha.felling@yavr.io, supplied Microsoft Bookings URL. Requested demonstration target: 4/6 referrals and 4,500 Bips. Current fixtures include fixed dates and derived totals; verify the live rendered figures rather than assuming those target values remain exact indefinitely. Staff demo identity remains Alex Morgan, not Samantha. Other demo partners have their own managers.
