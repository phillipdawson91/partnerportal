# Yavrio Partner Portal: start here

This started as a Lovable proof of concept (snapshot 1 December 2026). It is now a self-hosted project: Lovable tooling has been removed and the app deploys to Azure Static Web Apps with its own API in `api/`. Preserve the existing behaviour and design unless Phillip asks for a change.

Read `README.md`, `docs/DEPLOYMENT.md` and `docs/SHAREPOINT-SETUP.md` for the current architecture. The handover documents below describe the original product and remain the source for business rules.

Read these first:
1. `handover/README.md` for setup and contents.
2. `handover/SPECIFICATIONS.md` for the product and business rules.
3. `handover/DESIGN.md` and the original brand PDF for the visual system.
4. `handover/API-CONTRACT.md` for Microsoft integration boundaries.
5. `handover/STATUS-AND-VERIFICATION.md` for what is implemented versus still required.
6. `AGENTS.md` for project conventions (its Lovable-managed block has been removed).

## Non-negotiable rules
- Microsoft-only: Entra ID/MSAL, Azure API and Microsoft data. Do not introduce Supabase or Lovable Cloud.
- Route all application data access through `src/services/portalApi.ts`. Components must not call fetch directly.
- Enforce partner isolation on the real API, not just in UI. Staff impersonation requires server verification and auditing. Include acting partner in query keys and clear partner caches when switching.
- Preserve existing routes, the back office, Bip economy, reward values and missions.
- Prices belong in `src/config/pricing.ts`; reward values in `src/config/bips.ts`; calculation changes need concrete tests.
- No leaderboards or per-person Bips totals. Team maximum is 10; Bips are pooled per partner.
- No em dashes in UI. Use only "Open Banking" and "Enhanced Treasury Connection" for connections; "Fraud" for that product and "change requests" for changes to scope.
- Use the supplied Yavrio logo assets, never redraw the logo. Home uses one layered logo, not three separate logos or circular rings.
- Use existing semantic tokens and UI components. Magenta is reserved for campaigns and unlock moments.
- Keep TanStack Start/Router, React and Tailwind v4. Do not replace routing with React Router. Portal routes use the pathless `_portal` layout and `ssr:false`.
- Never store secrets in frontend source. Every VITE_ variable is public browser configuration.

## Hosting, API and content (added after the Lovable handover)
- Build is TanStack Start in SPA mode (`vite.config.ts`): one prerendered `index.html` shell, every route client-only (`defaultSsr: false` in `src/start.ts`). Do not reintroduce Nitro, Cloudflare or the Lovable Vite helper.
- `staticwebapp.config.json` at the root is a template; `scripts/postbuild-swa.mjs` writes the real one into `dist/client` with CSP hashes for the shell's inline scripts. Keep the CSP strict; add hosts to it rather than adding `unsafe-inline` for scripts.
- Public files must not share a name with a route (thumbnails live in `public/thumbnails`, not `public/resources`).
- Feature switches: `src/config/features.ts` and `VITE_FEATURES`. Every nav item and page belongs to a feature; switched-off pages redirect. Launch = resources, enablement, help, refer.
- Collateral comes from the SharePoint partner library through `api/src/lib/catalog.ts`. Category, product and region are inferred from folder and file names (tested in `api/test/catalog.test.ts`). Anything named DRAFT/INTERNAL/WIP/ARCHIVE is never served. Files are opened only through `GET /api/resources/{id}/link`, which accepts catalogue ids only.
- Partners are linked by Microsoft **tenant id** in the "Portal Partners" SharePoint list, never by email domain alone.
- Regional hubs live at `/regions/<us|canada|uk|eu>` (`src/config/regions.ts`); "/regions" sends a partner to their territory. Hub prices come only from `src/config/pricing.ts`; regional material is anything tagged with that region but not all regions.
- Keep `api/src/lib/types.ts` in step with `src/types/portal.ts`.
- API needs `npm ci` (lockfile uses legacy peer deps, see `api/.npmrc`).

## First action in a new environment
Install with Bun using the included lockfile, copy `.env.example` to `.env`, leave `VITE_USE_MOCKS=true`, then run the existing app and tests before making edits. Report any install/runtime portability issue instead of silently replacing the framework or claiming Azure services already exist.

Suggested initial prompt: "Read CLAUDE.md and all handover documents. Run the existing Yavrio Partner Portal in mock mode and its tests. Preserve the design and business rules. Summarise what works and what still requires Azure before changing anything."
