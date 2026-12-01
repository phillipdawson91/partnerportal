<!-- The Lovable-managed block was removed on 1 December 2026: this project is no longer connected to Lovable. See CLAUDE.md. -->

## Yavrio Partner Portal
- No Lovable Cloud/Supabase: auth is Microsoft Entra ID via MSAL (src/auth/AuthProvider.tsx); data stays in Microsoft. Why: client requirement.
- All data access goes through src/services/portalApi.ts (mock when VITE_USE_MOCKS != "false"); components never call fetch. Why: real Azure Functions API swaps in there only.
- Query keys include the acting partner id; impersonation clears partner caches. Why: never leak one partner's data to another.
- Prices live only in src/config/pricing.ts; maths in src/lib/estimator.ts (tested). Why: single place to change prices.
- Portal pages live under the pathless _portal layout with ssr:false, and the whole app builds as a static SPA. Why: MSAL and session are browser-only, and Azure Static Web Apps serves static files.
- Which pages exist is set by VITE_FEATURES (src/config/features.ts). Why: launch the collateral hub before the CRM API exists.
- Collateral and enablement come from SharePoint via api/ (catalog.ts); partners are linked by tenant id in the Portal Partners list. Why: marketing publishes without code, and access is safe.
- Bips (reward points) values live only in src/config/bips.ts; balance maths in src/lib/bips.ts (tested). Why: one place to tune the game.
- Streak, campaign and book maths live in src/lib/streak.ts, src/lib/campaigns.ts, src/lib/book.ts (tested in streak.test.ts). Why: rules stay in one testable place.
- Celebration moments are remembered per user and partner in localStorage and never repeat. Why: moments must feel special, not noisy.
- Message alerts: public/push-sw.js only shows Web Push alerts and opens links (never caches); devices saved via portalApi.savePushDevice (POST /notifications/devices); links built in src/lib/push.ts. Why: Azure sends alerts, portal only receives.
