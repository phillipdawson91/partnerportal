# Yavrio Partner Portal

Self-service portal for Yavrio's Microsoft Dynamics partners: collateral, sales and partner enablement, and (later) referrals, earnings and Bip Rewards. Hosted on Azure Static Web Apps at a Yavrio address; partners sign in with their own Microsoft work account; content is managed in SharePoint.

| | |
|---|---|
| Front end | React 19, TanStack Start (SPA mode) and Router, Tailwind v4. `src/` |
| API | Azure Functions (Node 20, TypeScript). `api/` |
| Sign-in | Microsoft Entra ID, multi-tenant, MSAL |
| Content and data | SharePoint library (collateral, learning path) and SharePoint lists (partners, access requests, progress) via Microsoft Graph |
| Hosting | Azure Static Web Apps, deployed by `.github/workflows/deploy.yml` |

## Run it

```bash
bun install
cp .env.example .env      # demo mode: sample data, no Azure needed
bun run dev               # http://localhost:5173
```

Demo sign-in buttons let you be a partner, Yavrio staff, or someone from an unlinked firm (Request access). Set `VITE_FEATURES=launch` in `.env` to see the launch version (Resources, Enablement, Help).

```bash
bun run test                          # web app tests
cd api && npm ci && npm test          # API tests
bun run build && bun run serve:static # production build served like Azure, http://localhost:4280
```

## Docs
- `docs/DEPLOYMENT.md`: Azure, Entra and GitHub setup, step by step.
- `docs/SHAREPOINT-SETUP.md`: how marketing publishes and how staff approve partners.
- `CLAUDE.md`: rules for anyone (or any AI) changing the code.
- `handover/`: original product specification, design, API contract and status.
