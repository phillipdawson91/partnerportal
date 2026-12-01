<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Yavrio Partner Portal
- No Lovable Cloud/Supabase: auth is Microsoft Entra ID via MSAL (src/auth/AuthProvider.tsx); data stays in Microsoft. Why: client requirement.
- All data access goes through src/services/portalApi.ts (mock when VITE_USE_MOCKS != "false"); components never call fetch. Why: real Azure Functions API swaps in there only.
- Query keys include the acting partner id; impersonation clears partner caches. Why: never leak one partner's data to another.
- Prices live only in src/config/pricing.ts; maths in src/lib/estimator.ts (tested). Why: single place to change prices.
- Portal pages live under the pathless _portal layout with ssr:false. Why: MSAL and session are browser-only.
- Bips (reward points) values live only in src/config/bips.ts; balance maths in src/lib/bips.ts (tested). Why: one place to tune the game.
- Streak, campaign and book maths live in src/lib/streak.ts, src/lib/campaigns.ts, src/lib/book.ts (tested in streak.test.ts). Why: rules stay in one testable place.
- Celebration moments are remembered per user and partner in localStorage and never repeat. Why: moments must feel special, not noisy.
- Message alerts: public/push-sw.js only shows Web Push alerts and opens links (never caches); devices saved via portalApi.savePushDevice (POST /notifications/devices); links built in src/lib/push.ts. Why: Azure sends alerts, portal only receives.
