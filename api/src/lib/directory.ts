// Partner directory, access requests and enablement progress, kept in SharePoint lists so
// Yavrio staff manage them in SharePoint with no extra admin tool. See docs/SHAREPOINT-SETUP.md.
import { config } from "./config.js";
import { graph, graphAll } from "./graph.js";

export type Region = "UK" | "EU" | "US" | "Canada" | "Singapore";
export type Bracket = "A" | "B" | "C" | "D" | "E";

export interface PartnerRecord {
  itemId: string; partnerId: string; name: string;
  /** Entra tenant ids of the firm. This, not email domain, decides who belongs to the partner. */
  tenantIds: string[];
  emailDomains: string[]; admins: string[]; territory: Region; bracket: Bracket;
  commissionRate: 0.1 | 0.2; referralCommitment: string; status: "Active" | "Paused";
  manager: { name: string; email: string; bookingUrl: string };
}

interface ListItem<F> { id: string; fields: F }
const list = (name: string) => `/sites/${config.directorySiteId}/lists/${encodeURIComponent(name)}/items`;
const csv = (v: unknown) => String(v ?? "").split(/[,;\n]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
const REGIONS: Region[] = ["UK", "EU", "US", "Canada", "Singapore"];
const BRACKETS: Bracket[] = ["A", "B", "C", "D", "E"];

/** Accepts 0.1 / 0.2 or 10 / 20 (percent). Anything else is the standard 10%. */
export function commission(v: unknown): 0.1 | 0.2 {
  const n = Number(v);
  const rate = n > 1 ? n / 100 : n;
  return rate >= 0.2 ? 0.2 : 0.1;
}

export function toPartner(item: ListItem<Record<string, unknown>>): PartnerRecord {
  const f = item.fields;
  const territory = REGIONS.find((r) => r === f["Territory"]) ?? "UK";
  const bracket = BRACKETS.find((b) => b === String(f["Bracket"] ?? "").trim().charAt(0)) ?? "A";
  return {
    itemId: item.id,
    partnerId: String(f["PartnerId"] ?? `p-${item.id}`),
    name: String(f["Title"] ?? ""),
    tenantIds: csv(f["TenantIds"]),
    emailDomains: csv(f["EmailDomains"]),
    admins: csv(f["Admins"]),
    territory, bracket,
    commissionRate: commission(f["CommissionRate"]),
    referralCommitment: String(f["ReferralCommitment"] ?? ""),
    status: f["Status"] === "Paused" ? "Paused" : "Active",
    manager: {
      name: String(f["ManagerName"] ?? "Yavrio partner team"),
      email: String(f["ManagerEmail"] ?? "partners@yavr.io"),
      bookingUrl: String(f["ManagerBookingUrl"] ?? "https://www.yavr.io"),
    },
  };
}

let partnerCache: { at: number; rows: PartnerRecord[] } | null = null;
export async function allPartners(): Promise<PartnerRecord[]> {
  if (partnerCache && Date.now() - partnerCache.at < 60_000) return partnerCache.rows;
  const items = await graphAll<ListItem<Record<string, unknown>>>(`${list(config.partnersList)}?expand=fields&$top=500`);
  const rows = items.map(toPartner).filter((p) => p.name);
  partnerCache = { at: Date.now(), rows };
  return rows;
}

/** Match on tenant id only: email/UPN domains are not a safe basis for access in a multi-tenant app. */
export function matchPartner(partners: PartnerRecord[], tid: string): PartnerRecord | null {
  const t = tid.toLowerCase();
  return partners.find((p) => p.status === "Active" && p.tenantIds.includes(t)) ?? null;
}
export async function findPartnerForUser(tid: string, _email: string) { return matchPartner(await allPartners(), tid); }
export async function findPartnerById(partnerId: string) { return (await allPartners()).find((p) => p.partnerId === partnerId) ?? null; }
/** Suggests which partner an access request probably belongs to, for staff to confirm. Never grants access. */
export async function suggestPartnerByDomain(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return (await allPartners()).find((p) => p.emailDomains.includes(domain)) ?? null;
}

// ---- access requests ----
const NON_INDEXED = "HonorNonIndexedQueriesWarningMayFailRandomly";
const odataString = (s: string) => `'${s.replace(/'/g, "''")}'`;

export async function hasPendingRequest(oid: string): Promise<boolean> {
  const rows = await graphAll<ListItem<Record<string, unknown>>>(
    `${list(config.accessRequestsList)}?expand=fields&$filter=fields/UserObjectId eq ${odataString(oid)}&$top=20`, 20, NON_INDEXED);
  return rows.some((r) => r.fields["Status"] === "Pending" || !r.fields["Status"]);
}

export async function createAccessRequest(r: {
  oid: string; tid: string; name: string; email: string; company: string; jobTitle: string; note: string; suggestedPartner: string;
}) {
  await graph(list(config.accessRequestsList), {
    method: "POST",
    body: JSON.stringify({ fields: {
      Title: r.name, Email: r.email, UserObjectId: r.oid, TenantId: r.tid, Company: r.company,
      JobTitle: r.jobTitle, Note: r.note, SuggestedPartner: r.suggestedPartner, Status: "Pending",
    } }),
  });
}

// ---- enablement progress ----
export async function completedModules(oid: string): Promise<{ itemId: string; moduleId: string }[]> {
  const rows = await graphAll<ListItem<Record<string, unknown>>>(
    `${list(config.progressList)}?expand=fields&$filter=fields/UserObjectId eq ${odataString(oid)}&$top=200`, 500, NON_INDEXED);
  return rows.map((r) => ({ itemId: r.id, moduleId: String(r.fields["ModuleId"] ?? "") })).filter((r) => r.moduleId);
}

export async function setModuleComplete(oid: string, email: string, partnerId: string | null, moduleId: string, done: boolean) {
  const existing = (await completedModules(oid)).filter((r) => r.moduleId === moduleId);
  if (done && !existing.length) {
    await graph(list(config.progressList), {
      method: "POST",
      body: JSON.stringify({ fields: { Title: email, UserObjectId: oid, PartnerId: partnerId ?? "", ModuleId: moduleId, CompletedOn: new Date().toISOString() } }),
    });
  }
  if (!done) for (const r of existing) await graph(`${list(config.progressList)}/${r.itemId}`, { method: "DELETE" });
}
