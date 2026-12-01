# Yavrio Partner Portal: start here

This ZIP is a source snapshot of the existing Yavrio proof of concept, not a request to rebuild it. Preserve the current behaviour and design unless Phillip asks for a change.

Read these first:
1. `handover/README.md` for setup and contents.
2. `handover/SPECIFICATIONS.md` for the product and business rules.
3. `handover/DESIGN.md` and the original brand PDF for the visual system.
4. `handover/API-CONTRACT.md` for Microsoft integration boundaries.
5. `handover/STATUS-AND-VERIFICATION.md` for what is implemented versus still required.
6. Existing `AGENTS.md` for project conventions. Its Lovable-managed block describes the original editor environment; it is not proof that Cloud, a database, or connectors are enabled. The Microsoft-only project rules below it are authoritative.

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

## First action in a new environment
Install with Bun using the included lockfile, copy `.env.example` to `.env`, leave `VITE_USE_MOCKS=true`, then run the existing app and tests before making edits. Report any install/runtime portability issue instead of silently replacing the framework or claiming Azure services already exist.

Suggested initial prompt: "Read CLAUDE.md and all handover documents. Run the existing Yavrio Partner Portal in mock mode and its tests. Preserve the design and business rules. Summarise what works and what still requires Azure before changing anything."
