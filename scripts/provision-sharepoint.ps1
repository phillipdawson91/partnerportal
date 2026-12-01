<#
  One-off SharePoint setup for the Yavrio partner portal. Safe to run more than once.

  1. Creates the three lists the portal API reads and writes, with the exact column names it expects:
     Portal Partners, Portal Access Requests, Portal Enablement Progress.
  2. Gives the portal API app (Sites.Selected) Read on the Sales & Marketing site (the partner library)
     and Write on the Partner Portal site (the lists). It can reach no other site.

  Run as a SharePoint admin with PnP.PowerShell 2.x:
    Install-Module PnP.PowerShell -Scope CurrentUser
    ./provision-sharepoint.ps1 -TenantName yavrio -ApiAppId <api app id> -PnPClientId <your PnP app registration id>
#>
param(
  [Parameter(Mandatory)] [string] $TenantName,
  [Parameter(Mandatory)] [string] $ApiAppId,
  [Parameter(Mandatory)] [string] $PnPClientId,
  [string] $LibrarySite = "SalesMarketing",
  [string] $ListsSite = "PartnerPortal"
)
$ErrorActionPreference = "Stop"
$root = "https://$TenantName.sharepoint.com"
$listsUrl = "$root/sites/$ListsSite"

Connect-PnPOnline -Url $listsUrl -Interactive -ClientId $PnPClientId

function Ensure-List([string] $title) {
  $list = Get-PnPList -Identity $title -ErrorAction SilentlyContinue
  if (-not $list) { $list = New-PnPList -Title $title -Template GenericList -OnQuickLaunch; Write-Host "Created list $title" }
  else { Write-Host "List $title already exists" }
  return $list
}
function Ensure-Field([string] $list, [string] $name, [string] $type, [string[]] $choices = @(), [string] $default = "", [switch] $Indexed) {
  if (Get-PnPField -List $list -Identity $name -ErrorAction SilentlyContinue) { return }
  $params = @{ List = $list; DisplayName = $name; InternalName = $name; Type = $type; AddToDefaultView = $true }
  if ($choices.Count) { $params.Choices = $choices }
  Add-PnPField @params | Out-Null
  if ($default) { Set-PnPField -List $list -Identity $name -Values @{ DefaultValue = $default } }
  if ($Indexed) { Set-PnPField -List $list -Identity $name -Values @{ Indexed = $true } }
  Write-Host "  + $name ($type)"
}

$p = "Portal Partners"; Ensure-List $p | Out-Null
Ensure-Field $p "PartnerId" Text
Ensure-Field $p "TenantIds" Text
Ensure-Field $p "EmailDomains" Text
Ensure-Field $p "Admins" Note
Ensure-Field $p "Territory" Choice @("UK", "EU", "US", "Canada", "Singapore") "UK"
Ensure-Field $p "Bracket" Choice @("A", "B", "C", "D", "E") "A"
Ensure-Field $p "CommissionRate" Number -default "10"
Ensure-Field $p "ReferralCommitment" Text
Ensure-Field $p "ManagerName" Text
Ensure-Field $p "ManagerEmail" Text
Ensure-Field $p "ManagerBookingUrl" Text
Ensure-Field $p "Status" Choice @("Active", "Paused") "Active"

$r = "Portal Access Requests"; Ensure-List $r | Out-Null
Ensure-Field $r "Email" Text
Ensure-Field $r "UserObjectId" Text -Indexed
Ensure-Field $r "TenantId" Text
Ensure-Field $r "Company" Text
Ensure-Field $r "JobTitle" Text
Ensure-Field $r "Note" Note
Ensure-Field $r "SuggestedPartner" Text
Ensure-Field $r "Status" Choice @("Pending", "Approved", "Declined") "Pending"

$g = "Portal Enablement Progress"; Ensure-List $g | Out-Null
Ensure-Field $g "UserObjectId" Text -Indexed
Ensure-Field $g "PartnerId" Text
Ensure-Field $g "ModuleId" Text
Ensure-Field $g "CompletedOn" DateTime

# Sites.Selected grants (needs SharePoint admin). The cmdlet was renamed in newer PnP versions.
$grant = if (Get-Command Grant-PnPEntraIDAppSitePermission -ErrorAction SilentlyContinue) { "Grant-PnPEntraIDAppSitePermission" } else { "Grant-PnPAzureADAppSitePermission" }
& $grant -AppId $ApiAppId -DisplayName "Yavrio Partner Portal API" -Site "$root/sites/$LibrarySite" -Permissions Read
& $grant -AppId $ApiAppId -DisplayName "Yavrio Partner Portal API" -Site $listsUrl -Permissions Write
Write-Host "Done. Lists are ready and the API can read $LibrarySite and write $ListsSite."
