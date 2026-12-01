# Deploying the partner portal

The portal is a static web app plus a small API, both hosted by **Azure Static Web Apps** (SWA) at a Yavrio address such as `partners.yavr.io`. Partners sign in with their own Microsoft work account. Files stay in SharePoint.

```
Partner's browser ──► partners.yavr.io (Static Web Apps)
                        ├─ /            the portal (static files, built from this repo)
                        └─ /api/*       Azure Functions (api/ folder)
                                          ├─ checks the Microsoft token
                                          ├─ reads the partner library in SharePoint (Graph)
                                          └─ reads/writes the Portal lists in SharePoint (Graph)
```

Allow about half a day for steps 1 to 6. Step 7 is DNS for the custom domain.

## 1. GitHub repository

1. Create a private repository, for example `yavrio/partner-portal`, and push this folder to `main`.
2. Nothing is deployed yet. The workflow in `.github/workflows/deploy.yml` needs the settings below first.

## 2. Static Web App

In the Azure portal: **Create a resource > Static Web App**.

| Setting | Value |
|---|---|
| Plan | **Standard** (needed for custom domains with your own sign-in and for the managed API in production) |
| Region | West Europe (or nearest) |
| Source | GitHub, the repo above, branch `main` |
| Build presets | Custom. App location `dist/client`, API location `api`, output location empty |

Azure adds its own workflow file to the repo. **Delete Azure's generated file** and keep `deploy.yml`, which runs the tests first.

Copy the **deployment token** (Static Web App > Overview > Manage deployment token) into the GitHub secret `AZURE_STATIC_WEB_APPS_API_TOKEN`.

## 3. Microsoft Entra app registrations (in Yavrio's tenant)

Two registrations. Both are **multi-tenant** ("Accounts in any organizational directory") so partners sign in with their own work accounts.

### 3a. API: "Yavrio Partner Portal API"
1. App registrations > New. Multi-tenant. No redirect URI.
2. **Expose an API**: set the Application ID URI to `api://<api-client-id>`, add scope `Portal.Access` (admins and users can consent; display name "Use the Yavrio partner portal").
3. **Manifest**: set `"accessTokenAcceptedVersion": 2`.
4. **Certificates & secrets**: new client secret for Graph. Store it in Key Vault (step 5).
5. **API permissions** (Microsoft Graph, *Application*): `Sites.Selected`. Grant admin consent.
6. Optional: **App roles** > add `Portal.Staff` (members) if not everyone in Yavrio's tenant should be staff, and set `STAFF_APP_ROLE=Portal.Staff`.

### 3b. Portal (browser): "Yavrio Partner Portal"
1. App registrations > New. Multi-tenant.
2. **Authentication** > Add platform > **Single-page application**, redirect URIs:
   `https://partners.yavr.io`, the SWA default `https://<name>.azurestaticapps.net`, and `http://localhost:5173` for development.
3. **API permissions**: add *My APIs* > Yavrio Partner Portal API > `Portal.Access` (delegated).

GitHub variables: `VITE_AZURE_CLIENT_ID` = this app's client id; `VITE_API_SCOPE` = `api://<api-client-id>/Portal.Access`.

**Partner consent.** The first person from each partner firm to sign in sees a Microsoft consent screen. Some firms block user consent; their IT admin can approve once with:
`https://login.microsoftonline.com/<their-tenant>/adminconsent?client_id=<portal-client-id>`
Put that link in the partner welcome email.

## 4. SharePoint lists and site access (one script)

A SharePoint admin runs `scripts/provision-sharepoint.ps1` once (PnP.PowerShell 2.x). It creates the three Portal lists with the exact columns the API expects and gives the API app Read on the Sales & Marketing site and Write on the Partner Portal site. It is safe to run again.

```powershell
./scripts/provision-sharepoint.ps1 -TenantName yavrio -ApiAppId <api-client-id> -PnPClientId <your PnP app id>
```

The manual steps below are what the script does, for reference.

## 4. Give the API access to exactly two SharePoint sites

`Sites.Selected` means the API can reach nothing until you grant a site. A SharePoint admin runs, in PowerShell with PnP.PowerShell (newer PnP versions name the cmdlet `Grant-PnPEntraIDAppSitePermission`; the Graph alternative is `POST /sites/{site-id}/permissions`):

```powershell
# Read access to the site with the partner library (Sales & Marketing)
Grant-PnPAzureADAppSitePermission -AppId <api-client-id> -DisplayName "Partner Portal API" -Site https://yavrio.sharepoint.com/sites/SalesMarketing -Permissions Read
# Write access to the site holding the Portal lists (see SHAREPOINT-SETUP.md)
Grant-PnPAzureADAppSitePermission -AppId <api-client-id> -DisplayName "Partner Portal API" -Site https://yavrio.sharepoint.com/sites/PartnerPortal -Permissions Write
```

The API cannot read HR, finance or any other site.

## 5. API settings

Static Web App > **Environment variables** (Production). Use Key Vault references for the secret.

| Name | Value |
|---|---|
| `API_AUDIENCE` | `api://<api-client-id>` |
| `API_CLIENT_ID` | `<api-client-id>` |
| `API_SCOPE_NAME` | `Portal.Access` |
| `YAVRIO_TENANT_ID` | Yavrio's Entra tenant id |
| `STAFF_APP_ROLE` | empty, or `Portal.Staff` |
| `GRAPH_CLIENT_ID` | `<api-client-id>` |
| `GRAPH_CLIENT_SECRET` | `@Microsoft.KeyVault(SecretUri=...)` |
| `RESOURCE_DRIVE_ID` | drive id of the Sales & Marketing document library (see below) |
| `RESOURCE_ROOT_PATH` | folder path inside that library, e.g. `Marketing/1. 2026/2. Partners/1. Partner Portal Assets/Portal Library` |
| `DIRECTORY_SITE_ID` | site id of the Portal lists site, e.g. `yavrio.sharepoint.com,<guid>,<guid>` |
| `ACCESS_REQUEST_WEBHOOK_URL` | optional: Power Automate "When an HTTP request is received" URL that posts to a Teams channel |

Find ids with Graph Explorer:
`GET https://graph.microsoft.com/v1.0/sites/yavrio.sharepoint.com:/sites/SalesMarketing:/drives` (drive id) and
`GET https://graph.microsoft.com/v1.0/sites/yavrio.sharepoint.com:/sites/PartnerPortal` (site id).

Turn on **Application Insights** for the Static Web App. Every file opened is logged as a `resource_opened` event with resource, partner and user, so you can report what partners use.

## 6. GitHub variables and first deploy

Set the repository variables listed at the top of `deploy.yml`. Use `VITE_FEATURES=launch` for the collateral and enablement launch. Push to `main` and watch the Actions tab. When it is green, open the `azurestaticapps.net` URL, sign in with a Yavrio account (you land on Resources as staff), then with a test partner account.

## 7. Custom domain

Static Web App > **Custom domains** > Add `partners.yavr.io`. Add the CNAME record it shows at your DNS provider (`partners` > `<name>.azurestaticapps.net`). The certificate is issued automatically. Then add a link to `https://partners.yavr.io` on yavr.io (header or footer, "Partner login").

## Local development

```bash
bun install
cp .env.example .env            # VITE_USE_MOCKS=true, demo data, no Azure needed
bun run dev
```

Production-like local check of the static build (same routing fallback and security headers as Azure):

```bash
bun run build && bun run serve:static    # http://localhost:4280
```

API locally needs Azure Functions Core Tools and a `api/local.settings.json` copied from `local.settings.example.json`.

## Switching on more of the portal later

`VITE_FEATURES` decides which pages exist. Launch value `launch` = Resources, Enablement, Help and the external "Refer a customer" link. When the CRM-backed endpoints in `handover/API-CONTRACT.md` are built, add features one at a time, e.g. `launch,home,journey,referrals`, then `all`. Pages that are off redirect to Resources and disappear from the menus.
