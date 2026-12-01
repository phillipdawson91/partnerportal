// All settings come from Function App application settings (secrets via Key Vault references).
// Nothing here is ever sent to the browser.

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing setting ${name}`);
  return v;
}
const optional = (name: string, fallback = "") => process.env[name] ?? fallback;

export const config = {
  /** Accepted token audiences: the API app's ID URI and its client id. */
  get audiences() { return [required("API_AUDIENCE"), optional("API_CLIENT_ID")].filter(Boolean); },
  get scopeName() { return optional("API_SCOPE_NAME", "Portal.Access"); },
  /** Yavrio's own Entra tenant. Everyone signing in from it is staff, unless STAFF_APP_ROLE narrows it. */
  get yavrioTenantId() { return required("YAVRIO_TENANT_ID"); },
  get staffAppRole() { return optional("STAFF_APP_ROLE"); },

  get graphTenantId() { return optional("GRAPH_TENANT_ID") || required("YAVRIO_TENANT_ID"); },
  get graphClientId() { return required("GRAPH_CLIENT_ID"); },
  get graphClientSecret() { return required("GRAPH_CLIENT_SECRET"); },

  get resourceDriveId() { return required("RESOURCE_DRIVE_ID"); },
  /** Folder inside the drive that holds the partner library. Everything below it can be shown to partners. */
  get resourceRootPath() { return required("RESOURCE_ROOT_PATH"); },
  get directorySiteId() { return required("DIRECTORY_SITE_ID"); },
  get partnersList() { return optional("PARTNERS_LIST", "Portal Partners"); },
  get accessRequestsList() { return optional("ACCESS_REQUESTS_LIST", "Portal Access Requests"); },
  get progressList() { return optional("PROGRESS_LIST", "Portal Enablement Progress"); },
  /** Optional Power Automate / Teams workflow URL told about new access requests. */
  get accessRequestWebhookUrl() { return optional("ACCESS_REQUEST_WEBHOOK_URL"); },
};
