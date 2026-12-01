// Turns the SharePoint partner library into the portal's resource catalogue.
//
// Marketing publishes by putting a file in the right folder. Type, Dynamics product and region
// are worked out from folder and file names, and optional library columns can override them:
//   PortalTitle, PortalDescription, PortalType, PortalErp, PortalRegions, PortalFeatured, PortalHidden.
// Anything in a folder or file named DRAFT, INTERNAL, WIP or ARCHIVE never reaches partners.
// A folder named "Enablement" holds the learning path: one numbered subfolder per module.
import { config } from "./config.js";
import { encodePath, graph, graphAll } from "./graph.js";
import type { Erp, EnablementModule, Region, Resource, ResourceFormat, ResourceType } from "./types.js";

const ALL_ERP: Erp[] = ["Business Central", "Finance & Operations"];
const ALL_REGIONS: Region[] = ["UK", "EU", "US", "Canada", "Singapore"];
const TYPES: ResourceType[] = [
  "Sales and product info", "Sales plays", "Customer stories", "Interactive demos", "Webinars",
  "How-to guides", "Pricing", "Tools and calculators", "Brand assets", "Legal",
];

/** "1. Sales & Product Information" -> "sales & product information" */
export const normalise = (s: string) => s.replace(/^\s*\d{1,2}(\.\d{1,2})*[.)]?\s+/, "").toLowerCase().trim();

const HIDDEN = /(^|[\s_\-[(.])(draft|internal|wip|archive|archived|old versions?|do not share)([\s_\-\])!.]|$)/i;
/** Never show drafts, internal files, Office lock files or system files. */
export function isHiddenName(name: string): boolean {
  return HIDDEN.test(name) || /^[_.~]/.test(name) || /^(thumbs\.db|desktop\.ini)$/i.test(name);
}

// Order matters: the first matching rule wins.
const TYPE_RULES: [RegExp, ResourceType][] = [
  [/success stor|case stud|testimonial|customer stor/, "Customer stories"],
  [/pricing|price list|commercials?\b|rate card/, "Pricing"],
  [/\bfaqs?\b|faq's|sales plays?|battle ?cards?|objection|competit|where yavrio fits|playbook/, "Sales plays"],
  [/how[ -]?to|user guides?|onboarding guide|set ?up guide|guides?$/, "How-to guides"],
  [/\bdemos?\b|click[ -]?through|walkthrough/, "Interactive demos"],
  [/webinar|recording|on[ -]demand/, "Webinars"],
  [/calculator|\btools?\b|roi\b/, "Tools and calculators"],
  [/agreement|contract|terms|legal|\bmsa\b|\bdpa\b/, "Legal"],
  [/brand|logo|screenshot|videos?\b|copy and wording|boilerplate|images?\b|press/, "Brand assets"],
  [/sales|product|presentation|information|brochure|deck|overview|one[ -]?pager|value prop/, "Sales and product info"],
];

const GENERIC: ResourceType = "Sales and product info";
const match = (name: string, rules: [RegExp, ResourceType][]) => rules.find(([re]) => re.test(normalise(name)))?.[1];

/**
 * Specific signals in the file name win ("...Success Story.pdf" is a customer story wherever it sits).
 * Otherwise the nearest folder decides. The generic "sales / product / deck" match on a file name
 * comes last, so "Add Payment Links to Sales Invoices" in How-to guides stays a how-to guide.
 */
export function inferType(folders: string[], fileName: string): ResourceType {
  const specific = TYPE_RULES.filter(([, t]) => t !== GENERIC);
  const fromName = match(fileName, specific);
  if (fromName) return fromName;
  for (const folder of [...folders].reverse()) {
    const hit = match(folder, TYPE_RULES);
    if (hit) return hit;
  }
  return GENERIC;
}

export function inferErp(folders: string[], fileName: string): Erp[] {
  const text = [...folders, fileName].map(normalise).join(" / ");
  const bc = /business central|\bbc\b/.test(text);
  // "Finance" on its own means Dynamics 365 Finance only as a folder name, or in "BC and Finance".
  const fo = /finance (&|and) operations|\bf ?& ?o\b|\bfno\b|(^| \/ )finance( \/ |$)|\b(bc|business central) and finance\b/.test(text);
  if (bc && !fo) return ["Business Central"];
  if (fo && !bc) return ["Finance & Operations"];
  return [...ALL_ERP];
}

const REGION_RULES: [RegExp, Region][] = [
  [/\buk\b|united kingdom|\bgbp\b/, "UK"],
  [/\beu\b|europe|\beur\b/, "EU"],
  [/\bus\b|\busa\b|united states|north america|\busd\b/, "US"],
  [/canada|\bcad\b/, "Canada"],
  [/singapore|\bapac\b|\bsgd\b/, "Singapore"],
];
export function inferRegions(folders: string[], fileName: string): Region[] {
  const text = [...folders, fileName].map(normalise).join(" / ");
  const hits = REGION_RULES.filter(([re]) => re.test(text)).map(([, r]) => r);
  return hits.length ? [...new Set(hits)] : [...ALL_REGIONS];
}

export function formatFor(fileName: string): ResourceFormat {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf") return "pdf";
  if (["ppt", "pptx", "key"].includes(ext)) return "deck";
  if (["doc", "docx", "txt", "rtf", "md", "html", "htm"].includes(ext)) return ext.startsWith("htm") ? "link" : "doc";
  if (["xls", "xlsx", "csv"].includes(ext)) return "sheet";
  if (["mp4", "mov", "webm", "m4v"].includes(ext)) return "video";
  if (["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(ext)) return "image";
  if (["zip"].includes(ext)) return "zip";
  if (ext === "url") return "link";
  return "other";
}

/** "5.5 Yavrio Cards BC and Finance.pdf" -> "Yavrio Cards BC and Finance"; drops trailing version numbers. */
export function titleFromFileName(fileName: string): string {
  return titleFromName(fileName.replace(/\.[a-z0-9]{2,5}$/i, ""));
}

/** "1. Yavrio in 20 minutes" -> "Yavrio in 20 minutes" (folders have no extension to strip). */
export function titleFromName(name: string): string {
  return name
    .replace(/^\s*\d{1,2}(\.\d{1,2})*[.)]?\s+/, "")
    .replace(/_/g, " ")
    .replace(/(\s+\d{1,4}){1,4}$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Link files (SharePoint "New > Link") hold the target as URL=... */
export function parseUrlFile(text: string): string | null {
  const m = /^URL=(.+)$/im.exec(text);
  const url = m?.[1]?.trim();
  return url && /^https:\/\//i.test(url) ? url : null;
}

/** Arcade, Storylane etc. are interactive demos; YouTube, Vimeo and Stream are videos. */
export function classifyLink(url: string): { format: ResourceFormat; type?: ResourceType } {
  if (/arcade\.software|storylane\.io|navattic\.com|supademo\.com|walnut\.io/i.test(url)) return { format: "demo", type: "Interactive demos" };
  if (/youtube\.com|youtu\.be|vimeo\.com|stream\.microsoft|microsoftstream/i.test(url)) return { format: "video" };
  return { format: "link" };
}

// ---- reading SharePoint ----

interface DriveItem {
  id: string; name: string; size?: number; webUrl: string;
  createdDateTime: string; lastModifiedDateTime: string;
  folder?: { childCount: number }; file?: { mimeType: string };
  thumbnails?: { large?: { url: string }; medium?: { url: string } }[];
  listItem?: { fields?: Record<string, unknown> };
}

export interface CatalogEntry extends Resource { driveItemId: string; webUrl: string }
export interface Catalog { resources: CatalogEntry[]; modules: EnablementModule[]; byId: Map<string, CatalogEntry> }

const SELECT = "$select=id,name,size,webUrl,createdDateTime,lastModifiedDateTime,folder,file&$expand=thumbnails($select=large,medium),listItem($expand=fields)&$top=200";
const children = (itemPath: string) => graphAll<DriveItem>(`/drives/${config.resourceDriveId}/${itemPath}/children?${SELECT}`, 2000);

const field = (f: Record<string, unknown> | undefined, k: string) => f?.[k];
const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/[,;]/) : []).map((s) => s.trim()).filter(Boolean);

async function toEntry(item: DriveItem, folders: string[]): Promise<CatalogEntry | null> {
  const f = item.listItem?.fields;
  if (field(f, "PortalHidden") === true) return null;
  let format = formatFor(item.name);
  let type = inferType(folders, item.name);
  let external: string | null = null;
  if (format === "link" && item.name.toLowerCase().endsWith(".url")) {
    external = parseUrlFile(await graph<string>(`/drives/${config.resourceDriveId}/items/${item.id}/content`));
    if (!external) return null;
    const c = classifyLink(external);
    format = c.format; if (c.type) type = c.type;
  }
  const typeOverride = TYPES.find((t) => t === field(f, "PortalType"));
  const erp = asList(field(f, "PortalErp")).filter((e): e is Erp => (ALL_ERP as string[]).includes(e));
  const regions = asList(field(f, "PortalRegions")).filter((r): r is Region => (ALL_REGIONS as string[]).includes(r));
  return {
    id: item.id, driveItemId: item.id, webUrl: item.webUrl,
    title: String(field(f, "PortalTitle") || titleFromFileName(item.name)),
    description: String(field(f, "PortalDescription") ?? "") || undefined,
    type: typeOverride ?? type,
    erp: erp.length ? erp : inferErp(folders, item.name),
    regions: regions.length ? regions : inferRegions(folders, item.name),
    format,
    // The document's own cover / first page, at a size that stays sharp on a card.
    thumbnailUrl: item.thumbnails?.[0]?.large?.url ?? item.thumbnails?.[0]?.medium?.url ?? "",
    viewUrl: external ?? "",
    downloadUrl: external ? null : "",
    managed: !external,
    addedOn: item.createdDateTime, updatedOn: item.lastModifiedDateTime,
    featured: field(f, "PortalFeatured") === true,
    sizeBytes: item.size,
  };
}

const ENABLEMENT = /^(enablement|learning path|training)$/;

async function walk(itemPath: string, folders: string[], depth: number, out: CatalogEntry[], moduleFolders: { item: DriveItem; folders: string[] }[]) {
  if (depth > 6 || out.length > 3000) return;
  for (const item of await children(itemPath)) {
    if (isHiddenName(item.name)) continue;
    if (item.folder) {
      if (ENABLEMENT.test(normalise(item.name))) {
        for (const m of await children(`items/${item.id}`)) if (m.folder && !isHiddenName(m.name)) moduleFolders.push({ item: m, folders: [...folders, item.name] });
        continue;
      }
      await walk(`items/${item.id}`, [...folders, item.name], depth + 1, out, moduleFolders);
    } else if (item.file) {
      const e = await toEntry(item, folders);
      if (e) out.push(e);
    }
  }
}

/** Module folder "2. Finding the right customers": files inside, or links to library files, become its resources. */
async function buildModule(folder: DriveItem, folders: string[], library: CatalogEntry[]): Promise<EnablementModule | null> {
  const f = folder.listItem?.fields;
  const step = Number(/^\s*(\d+)/.exec(folder.name)?.[1] ?? "99");
  const resources: CatalogEntry[] = [];
  for (const item of await children(`items/${folder.id}`)) {
    if (!item.file || isHiddenName(item.name)) continue;
    const e = await toEntry(item, [...folders, folder.name]);
    if (!e) continue;
    // A link to a file already in the library shows that file, so nothing has to be copied.
    const same = e.viewUrl && library.find((r) => decodeURIComponent(r.webUrl).toLowerCase() === decodeURIComponent(e.viewUrl).toLowerCase());
    resources.push(same || e);
  }
  if (!resources.length) return null;
  const audience = ["Everyone", "Sales", "Presales and consultants"].find((a) => a === field(f, "PortalAudience")) as EnablementModule["audience"] | undefined;
  return {
    id: `m-${folder.id}`, step, title: titleFromName(folder.name),
    summary: String(field(f, "PortalDescription") ?? ""),
    minutes: Number(field(f, "PortalMinutes")) || resources.length * 10,
    audience: audience ?? "Everyone",
    resources,
  };
}

let cache: { at: number; value: Promise<Catalog> } | null = null;
const TTL = 5 * 60_000;

/** The whole catalogue, cached for five minutes per Function instance. */
export function getCatalog(): Promise<Catalog> {
  if (cache && Date.now() - cache.at < TTL) return cache.value;
  const value = (async () => {
    const resources: CatalogEntry[] = [];
    const moduleFolders: { item: DriveItem; folders: string[] }[] = [];
    await walk(`root:/${encodePath(config.resourceRootPath)}:`, [], 0, resources, moduleFolders);
    const modules = (await Promise.all(moduleFolders.map((m) => buildModule(m.item, m.folders, resources))))
      .filter((m): m is EnablementModule => !!m).sort((a, b) => a.step - b.step);
    const byId = new Map<string, CatalogEntry>(resources.map((r) => [r.id, r]));
    for (const m of modules) for (const r of m.resources) byId.set(r.id, r as CatalogEntry);
    return { resources, modules, byId };
  })();
  cache = { at: Date.now(), value };
  value.catch(() => { cache = null; });
  return value;
}

/** Strip server-only fields before sending to the browser. */
export function publicResource(e: Resource): Resource {
  const { driveItemId: _d, webUrl: _w, ...rest } = e as CatalogEntry;
  return rest;
}
