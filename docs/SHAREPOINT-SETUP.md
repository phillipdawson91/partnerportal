# Running the portal from SharePoint

Everything partners see comes from SharePoint. Nobody needs to touch code to publish a deck, add a partner or approve access.

## 1. The partner library (collateral)

One folder is the portal: everything below it can be shown to partners. Set its path in `RESOURCE_ROOT_PATH`.

Recommended: use the existing structure in
`Sales & Marketing > Marketing > 1. 2026 > 2. Partners > 1. Partner Portal Assets`.
The "(For Gersh) Partner Portal Folder Structure" folder already follows the layout below. Rename it to **Portal Library** and point the portal at it. The other sibling folders hold the same files, so do not point the portal at the parent or partners will see duplicates.

```
Portal Library/
  Business Central/
    1. Sales & Product Information/      -> Sales and product info
    2. How-To Guides/                    -> How-to guides
    3. Pricing & Commercials/
       UK Pricing/  US Pricing/  EU Pricing/  Canada Pricing/   -> Pricing, tagged by region
    4. Brand Assets/                     -> Brand assets
    5. Customer Stories & Case Studies/  -> Customer stories
  Finance/                               -> same subfolders, tagged Finance & Operations
  Sales Plays/                           -> Sales plays (FAQs, battlecards, Where Yavrio fits)
  Webinars/                              -> Webinars (recordings, or links to them)
  Demos/                                 -> Interactive demos (links to Arcade etc.)
  Tools/                                 -> Tools and calculators (ROI calculator)
  Legal/                                 -> Legal (current partner agreements only)
  Enablement/                            -> the learning path, see section 3
```

### How the portal reads a file

| It works out | From | Example |
|---|---|---|
| Title | File name, minus numbering and trailing version numbers | `1. Yavrio Solution Deck.pdf` > "Yavrio Solution Deck" |
| Category | File name first, then the nearest folder | "...Client Success Story.pdf" > Customer stories |
| Dynamics product | A folder or name containing Business Central / BC, or Finance / F&O | `Business Central/...` > Business Central only |
| Region | UK, EU, US/USA, Canada, Singapore in a folder or file name | `US Pricing/...` > US only. No region named > all regions |
| New / Updated label | SharePoint created and modified dates | Shown for 30 days |
| Thumbnail | SharePoint's own preview of the first page | |

### Publishing rules for marketing
- **Add**: drop the file in the right folder. It appears within five minutes.
- **Update**: upload a new version over the old file (same name). Partners always get the latest, and the card shows "Updated".
- **Remove**: delete or move the file out of Portal Library.
- **Keep something private**: put `DRAFT`, `INTERNAL`, `WIP` or `ARCHIVE` in the file or folder name, or start it with `_`. The existing `CARDS DRAFT` folder is hidden by this rule.
- **Link instead of a file** (Arcade demo, YouTube webinar, web page): in the folder use **New > Link**. Arcade and similar links become interactive demos, YouTube, Vimeo and Stream become videos.
- **Never** put the internal competitor analysis, deal sheets or anything with customer data in Portal Library. Everything in it is shown to every partner.

### Optional columns (for finer control)
Add these to the document library (Library settings > Create column). All are optional; the folder rules work without them.

| Column | Type | Effect |
|---|---|---|
| PortalTitle | Single line | Overrides the title |
| PortalDescription | Multiple lines (plain) | Short description on the card. Strongly recommended for the top 20 files |
| PortalFeatured | Yes/No | Shows the file in "Start here" (keep it to three) |
| PortalType | Choice (the ten category names) | Overrides the category |
| PortalErp | Choice, multiple: Business Central, Finance & Operations | Overrides the product |
| PortalRegions | Choice, multiple: UK, EU, US, Canada, Singapore | Overrides regions |
| PortalHidden | Yes/No | Hides the file without moving it |

## 2. Partner directory and access (SharePoint lists)

Create a site for the portal's data, for example `https://yavrio.sharepoint.com/sites/PartnerPortal` (members: partner team only), with three lists. Column names must match exactly.

### Portal Partners
One row per partner firm.

| Column | Type | Notes |
|---|---|---|
| Title | (default) | Partner name, e.g. Northwind Dynamics Ltd |
| PartnerId | Single line | Stable id, e.g. `p-northwind`. Never change it once set |
| TenantIds | Single line | The firm's Microsoft tenant id(s), comma separated. **This is what grants access** |
| EmailDomains | Single line | e.g. `northwind-dynamics.co.uk`. Only used to suggest a match on access requests |
| Admins | Multiple lines | Emails of the partner's portal admins |
| Territory | Choice | UK, EU, US, Canada, Singapore |
| Bracket | Choice | A, B, C, D, E |
| CommissionRate | Number | 10 or 20 |
| ReferralCommitment | Single line | e.g. "6 referrals a quarter" |
| ManagerName / ManagerEmail / ManagerBookingUrl | Single line | Shown on Help |
| Status | Choice | Active, Paused. Paused removes access immediately |

Why tenant id and not email domain: anyone can create a Microsoft tenant and add any domain name as an unverified alias. The tenant id is fixed and issued by Microsoft, so it is the safe key.

### Portal Access Requests
Filled by the portal when someone from an unlinked firm asks for access.
Columns: Title, Email, UserObjectId, TenantId, Company, JobTitle, Note, SuggestedPartner (all single/multiple line text), Status (Choice: Pending, Approved, Declined; default Pending).

**Approving a request (about one minute):** open the request, copy its `TenantId` into the right partner's `TenantIds` (or create the partner row), set the request to Approved and email the person. Their next sign-in lands in the portal. Tip: a Power Automate flow on this list can post new requests to Teams and send the approval email; set `ACCESS_REQUEST_WEBHOOK_URL` for an instant Teams alert.

### Portal Enablement Progress
Written by the portal when someone ticks a module. Columns: Title, UserObjectId, PartnerId, ModuleId (single line text), CompletedOn (Date and time). Index the `UserObjectId` column (List settings > Indexed columns) once the list grows.

This list is also your enablement report: group by PartnerId to see which partners have completed training, which is the trigger for the "Enabled" journey stage and its 750 Bips later.

## 3. The learning path (Enablement folder)

```
Portal Library/Enablement/
  1. Yavrio in 20 minutes/
  2. Finding the right customers/
  3. Showing it working/
  4. Pricing and your commission/
  5. Setting up a customer/
  6. Card payments/
```

- One numbered folder per module; the number sets the order.
- Inside, put **links** (New > Link) to files already in the library rather than copies, so there is only ever one version. Paste the file's SharePoint address as the link.
- On each module folder you can set PortalDescription (the summary), plus two folder-only columns: PortalMinutes (Number) and PortalAudience (Choice: Everyone, Sales, Presales and consultants).

Suggested first modules match the demo: see `src/services/mockCatalog.ts` for wording you can reuse.
