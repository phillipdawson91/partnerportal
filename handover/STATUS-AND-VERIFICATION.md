# Implementation status and verification

## What this is
An existing functional frontend proof of concept with in-memory demo data, MSAL integration code and typed Azure REST client contracts. Not a supplied production backend or a native mobile application.

## Verified for this export
On 1 December 2026, `bunx vitest run --maxWorkers=2` passed all 38 tests in 7 files: reports (5), streak/campaign/book (11), Bips (8), estimator (5), nav (5), push links/text (3), routing (1). These are focused unit/component tests, not proof of every production integration. Current preview build telemetry at 12:14:04 UTC said `build OK`. No manual production build, fresh browser end-to-end chat run, real Microsoft login, phone notification delivery, or independent install outside Lovable was performed for this export.

Earlier project chat verification reported partner send -> staff inbox -> staff reply -> partner read in mock mode. That was historical testing, not newly repeated here.

## Ready in the source
All current partner/staff screens, mock sign-in, mock chat/replies, feedback, Bips, reward requests, campaign editors, customer case-study selector, team tools, layered progress logo, expandable Journey, earnings/reports, mobile navigation, PWA manifest/icons, browser permission flow and conversation links.

## Required for production
- Build/deploy the Azure API endpoints in API-CONTRACT. No Azure Functions, Logic Apps, CRM integration definitions or database infrastructure is contained here.
- Entra app registrations, API scope/consent, allowed redirect origins and server validation of access tokens, roles and partner membership.
- Durable Microsoft-backed storage for referrals/messages/team/ledger/configuration, isolated per partner. Mock data is a module-level object, resets on full reload/restart and is not shared across independent browsers/devices.
- Enforce permissions, read-only impersonation, team cap, domain checks, no overspending, idempotent rewards, claim review and campaign eligibility server-side. Frontend/mock checks are not a security boundary.
- CRM owner resolution and notification delivery to the owner's Teams/email/phone. Current frontend does not itself send real Teams/email/Web Push messages.
- Web Push private VAPID key and sender in Azure, user-bound device storage and revoked/stale subscription cleanup. Staff viewing as a partner cannot opt that device into the partner's alerts. Audit device lifecycle across sign-out/account switching: current browser permission/local indicator is device-wide, not a complete account revocation policy.
- `POST /case-study-requests` must actually email hello@yavr.io; mock only adds a pending ledger event. Ensure a request is not treated as a completed case study without review.
- Replace demo Azure Blob/Arcade/news URLs with actual accessible documents/demos. Their names/URLs in fixtures do not prove those documents exist.
- Authoritative journey progression, processing-volume reward jobs and campaign bonus-mission completion/award. Current mock journey is seeded; not every qualifying activity updates it automatically.
- Demo fixtures are fixed to dates in 2025/2026. Campaigns disappear once expired, and current-quarter/streak/Bips figures derive from fixture dates and totals. Requested 4/6 and 4,500 are demo targets, not permanent values guaranteed by the code.

## Home-screen and push limitations
PWA opens in standalone mode; it is not an App Store/Google Play binary. Notification permission requires HTTPS or a localhost secure context and browser support. On iOS Web Push requires supported iOS and opening the installed home-screen app. The notification worker never caches pages/assets, so offline functionality is not implemented. Without a public VAPID key, permission can be granted without creating a push subscription; an "on" indicator is not evidence of a deliverable push endpoint. Mock mode can show a local test alert, not background alerts sent by Azure.

## Hosting portability
The current source is TanStack Start with a Lovable Vite configuration helper and Nitro default Cloudflare target. Azure Static Web Apps fallback configuration files exist, but there is no proven standalone SWA-compatible build/deployment workflow in the checkout. An Azure developer must select and test an appropriate runtime or static/client build strategy, publish correct output and handle routes/auth/push worker accordingly. Do not assume copying this ZIP to SWA will deploy a working server bundle.

Generated route tree/build/cache outputs were excluded and must regenerate locally. Dependencies are referenced by package.json/bun.lock, not bundled. Preserve the helper initially; if removing Lovable development instrumentation later, replace its full plugin/runtime configuration deliberately. The generic original README is retained for provenance; the handover README has more specific setup guidance.

## Update, 1 December 2026: self-hosted build and collateral launch
Done since the handover snapshot, all committed in git:
- Lovable helper, Nitro/Cloudflare target and Lovable error reporting removed. TanStack Start SPA build produces `dist/client` with `index.html`; verified served by `scripts/serve-static.mjs` with Azure's routing fallback and the production CSP: deep links, reloads and sign-in redirects work with no console errors.
- The SWA fallback problem described above is fixed (there is now an `index.html`; `/api/*` is excluded from the fallback).
- New: feature switches, redesigned Resources, Enablement, Request access, and an Azure Functions API in `api/` implementing `/me`, `/partner`, `/resources/manifest`, `/resources/{id}/link`, `/enablement`, `/enablement/{id}/complete`, `/access-requests`.
- Tests: web app 51 passing (9 files); API 20 passing (3 files), including end-to-end handler tests with signed tokens and a faked Graph.
- Not yet done: real Azure resources, Entra registrations, SharePoint lists and a live sign-in (follow `docs/DEPLOYMENT.md`). The CRM-backed endpoints remain as described above and their pages stay switched off in the launch configuration.
