// End-to-end through the real handlers: a locally signed "Microsoft" token, and Graph faked at fetch level.
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

const handlers = new Map<string, (req: unknown, ctx: unknown) => Promise<{ status?: number; jsonBody?: any }>>();
vi.mock("@azure/functions", () => ({ app: { http: (name: string, o: { handler: any }) => handlers.set(name, o.handler) } }));

const YAVRIO = "aaaaaaaa-0000-0000-0000-000000000000";
const PARTNER_T = "bbbbbbbb-0000-0000-0000-000000000000";
const STRANGER_T = "cccccccc-0000-0000-0000-000000000000";
Object.assign(process.env, {
  API_AUDIENCE: "api://portal", API_SCOPE_NAME: "Portal.Access", YAVRIO_TENANT_ID: YAVRIO,
  GRAPH_CLIENT_ID: "g", GRAPH_CLIENT_SECRET: "s", RESOURCE_DRIVE_ID: "drive1", RESOURCE_ROOT_PATH: "Portal Library", DIRECTORY_SITE_ID: "site1",
});

let keys: Awaited<ReturnType<typeof generateKeyPair>>;
let jwk: Record<string, unknown>;
const progress: { id: string; fields: Record<string, unknown> }[] = [];
const requests: Record<string, unknown>[] = [];

const file = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, webUrl: `https://yavrio.sharepoint.com/lib/${name}`, createdDateTime: "2026-11-25T00:00:00Z", lastModifiedDateTime: "2026-11-25T00:00:00Z", file: { mimeType: "x" }, size: 10, ...extra });
const folder = (id: string, name: string) => ({ id, name, webUrl: "", createdDateTime: "", lastModifiedDateTime: "", folder: { childCount: 1 } });
const TREE: Record<string, unknown[]> = {
  root: [folder("f-sales", "1. Sales & Product Information"), folder("f-pricing", "3. Pricing & Commercials"), folder("f-draft", "CARDS DRAFT"), folder("f-en", "Enablement"), file("x-int", "[INTERNAL!] Competitor notes.pdf")],
  "f-sales": [file("i-deck", "1. Yavrio Solution Deck.pdf", { thumbnails: [{ large: { url: "https://yavrio.sharepoint.com/thumb/large/i-deck" }, medium: { url: "https://yavrio.sharepoint.com/thumb/medium/i-deck" } }], listItem: { fields: { PortalFeatured: true, PortalDescription: "Start here" } } }), file("i-demo", "Bank feeds demo.url")],
  "f-pricing": [folder("f-us", "US Pricing")],
  "f-us": [file("i-us", "Yavrio BC Pricing.pdf")],
  "f-draft": [file("i-secret", "Unreleased cards.pdf")],
  "f-en": [folder("f-m1", "1. Yavrio in 20 minutes")],
  "f-m1": [file("i-m1link", "Solution deck.url")],
};
const CONTENT: Record<string, string> = {
  "i-demo": "[InternetShortcut]\nURL=https://app.arcade.software/share/demo1",
  "i-m1link": "[InternetShortcut]\nURL=https://yavrio.sharepoint.com/lib/1. Yavrio Solution Deck.pdf",
};

const ok = (body: unknown, type = "application/json") => new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200, headers: { "content-type": type } });
function fakeFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("discovery/v2.0/keys")) return Promise.resolve(ok({ keys: [jwk] }));
  if (url.includes("/oauth2/v2.0/token")) return Promise.resolve(ok({ access_token: "app", expires_in: 3600 }));
  const u = new URL(url);
  const p = decodeURIComponent(u.pathname);
  let m: RegExpExecArray | null;
  if (p.includes("/lists/Portal Partners/items")) return Promise.resolve(ok({ value: [{ id: "1", fields: { Title: "Northwind", PartnerId: "p-northwind", TenantIds: PARTNER_T, EmailDomains: "northwind.example", Admins: "emma@northwind.example", Status: "Active" } }] }));
  if (p.includes("/lists/Portal Access Requests/items")) {
    if (init?.method === "POST") { requests.push(JSON.parse(String(init.body)).fields); return Promise.resolve(ok({})); }
    return Promise.resolve(ok({ value: requests.map((f, i) => ({ id: String(i), fields: f })) }));
  }
  if (p.includes("/lists/Portal Enablement Progress/items")) {
    if (init?.method === "POST") { progress.push({ id: String(progress.length + 1), fields: JSON.parse(String(init.body)).fields }); return Promise.resolve(ok({})); }
    if (init?.method === "DELETE") { const id = p.split("/").pop(); progress.splice(progress.findIndex((x) => x.id === id), 1); return Promise.resolve(new Response(null, { status: 204 })); }
    return Promise.resolve(ok({ value: progress }));
  }
  if (p.endsWith("root:/Portal Library:/children")) return Promise.resolve(ok({ value: TREE["root"] }));
  if ((m = /items\/([^/]+)\/children$/.exec(p))) return Promise.resolve(ok({ value: TREE[m[1]!] ?? [] }));
  if ((m = /items\/([^/]+)\/content$/.exec(p))) return Promise.resolve(ok(CONTENT[m[1]!] ?? "", "text/plain"));
  if ((m = /items\/([^/]+)\/preview$/.exec(p))) return Promise.resolve(ok({ getUrl: `https://yavrio.sharepoint.com/embed/${m[1]}` }));
  if ((m = /items\/([^/]+)$/.exec(p))) return Promise.resolve(ok({ id: m[1], "@microsoft.graph.downloadUrl": `https://yavrio.sharepoint.com/download/${m[1]}` }));
  return Promise.resolve(new Response("not faked: " + url, { status: 500 }));
}

async function token(tid: string, opts: { scp?: string; aud?: string; oid?: string; email?: string } = {}) {
  return new SignJWT({ tid, oid: opts.oid ?? `oid-${tid}`, scp: opts.scp ?? "Portal.Access", preferred_username: opts.email ?? "emma@northwind.example", name: "Test User" })
    .setProtectedHeader({ alg: "RS256", kid: "k1" }).setIssuer(`https://login.microsoftonline.com/${tid}/v2.0`)
    .setAudience(opts.aud ?? "api://portal").setIssuedAt().setExpirationTime("10m").sign(keys.privateKey);
}
function req(auth: string | null, o: { params?: Record<string, string>; query?: string; method?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const h = new Headers({ ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...o.headers });
  return { headers: h, params: o.params ?? {}, query: new URLSearchParams(o.query ?? ""), method: o.method ?? "GET", text: async () => JSON.stringify(o.body ?? {}) };
}
const ctx = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
const call = (name: string, r: unknown) => handlers.get(name)!(r, ctx);

beforeAll(async () => {
  keys = await generateKeyPair("RS256");
  jwk = { ...(await exportJWK(keys.publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
  await import("../src/functions/portal.js");
});
beforeEach(() => ctx.log.mockClear());

describe("sign-in and access", () => {
  it("refuses calls without a valid Microsoft token", async () => {
    expect((await call("me", req(null))).status).toBe(401);
    expect((await call("me", req(await token(PARTNER_T, { aud: "api://other" })))).status).toBe(401);
    expect((await call("me", req(await token(PARTNER_T, { scp: "User.Read" })))).status).toBe(403);
  });

  it("links a partner user by tenant and a Yavrio user as staff", async () => {
    expect((await call("me", req(await token(PARTNER_T)))).jsonBody).toMatchObject({ role: "partner_admin", partnerId: "p-northwind", access: "active" });
    expect((await call("me", req(await token(YAVRIO, { email: "alex@yavr.io" })))).jsonBody).toMatchObject({ role: "yavrio_staff", partnerId: null });
  });

  it("does not link a stranger who merely uses a partner's email domain", async () => {
    const stranger = await token(STRANGER_T, { email: "someone@northwind.example" });
    expect((await call("me", req(stranger))).jsonBody).toMatchObject({ partnerId: null, access: "none" });
    expect((await call("resourcesManifest", req(stranger))).status).toBe(403);
  });

  it("records one access request and then reports it as requested", async () => {
    const stranger = await token(STRANGER_T, { email: "sam@contoso.example", oid: "oid-sam" });
    expect((await call("accessRequests", req(stranger, { method: "POST", body: { company: "Contoso", jobTitle: "Lead" } }))).status).toBe(204);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ Company: "Contoso", Status: "Pending", TenantId: STRANGER_T });
    expect((await call("me", req(stranger))).jsonBody).toMatchObject({ access: "requested" });
  });

  it("only lets staff view as a partner", async () => {
    const asPartner = await call("partner", req(await token(PARTNER_T), { headers: { "x-act-as-partner": "p-other" } }));
    expect(asPartner.jsonBody).toMatchObject({ id: "p-northwind" });
    const staff = await call("partner", req(await token(YAVRIO), { headers: { "x-act-as-partner": "p-northwind" } }));
    expect(staff.jsonBody).toMatchObject({ id: "p-northwind", name: "Northwind" });
  });
});

describe("resources", () => {
  it("builds the catalogue from folders and hides drafts and internal files", async () => {
    const r = await call("resourcesManifest", req(await token(PARTNER_T)));
    const byTitle = Object.fromEntries((r.jsonBody as any[]).map((x) => [x.title, x]));
    expect(Object.keys(byTitle).sort()).toEqual(["Bank feeds demo", "Yavrio BC Pricing", "Yavrio Solution Deck"]);
    expect(byTitle["Yavrio Solution Deck"]).toMatchObject({ type: "Sales and product info", featured: true, description: "Start here", managed: true, thumbnailUrl: "https://yavrio.sharepoint.com/thumb/large/i-deck" });
    expect(byTitle["Yavrio BC Pricing"]).toMatchObject({ type: "Pricing", regions: ["US"], erp: ["Business Central"] });
    expect(byTitle["Bank feeds demo"]).toMatchObject({ type: "Interactive demos", format: "demo", viewUrl: "https://app.arcade.software/share/demo1", downloadUrl: null });
    expect(JSON.stringify(r.jsonBody)).not.toContain("driveItemId");
  });

  it("mints preview and download links only for catalogue files, and logs who opened what", async () => {
    const t = await token(PARTNER_T);
    expect((await call("resourceLink", req(t, { params: { id: "i-deck" }, query: "kind=view" }))).jsonBody).toEqual({ url: "https://yavrio.sharepoint.com/embed/i-deck", embed: true });
    expect((await call("resourceLink", req(t, { params: { id: "i-deck" }, query: "kind=download" }))).jsonBody).toEqual({ url: "https://yavrio.sharepoint.com/download/i-deck", embed: false });
    expect(ctx.log.mock.calls.some(([s]) => String(s).includes('"event":"resource_opened"') && String(s).includes("p-northwind"))).toBe(true);
    expect((await call("resourceLink", req(t, { params: { id: "i-secret" } }))).status).toBe(404);
    expect((await call("resourceLink", req(t, { params: { id: "x-int" } }))).status).toBe(404);
  });
});

describe("enablement", () => {
  it("builds modules from the Enablement folder, reusing library files through links", async () => {
    const t = await token(PARTNER_T);
    const e = (await call("enablement", req(t))).jsonBody;
    expect(e.modules).toHaveLength(1);
    expect(e.modules[0]).toMatchObject({ step: 1, title: "Yavrio in 20 minutes" });
    expect(e.modules[0].resources[0]).toMatchObject({ id: "i-deck", title: "Yavrio Solution Deck" });
    expect(e.completed).toEqual([]);
  });

  it("saves and clears progress for the signed-in person only", async () => {
    const t = await token(PARTNER_T);
    const id = (await call("enablement", req(t))).jsonBody.modules[0].id;
    expect((await call("enablementComplete", req(t, { method: "PUT", params: { moduleId: id } }))).status).toBe(204);
    expect((await call("enablement", req(t))).jsonBody.completed).toEqual([id]);
    expect((await call("enablementComplete", req(t, { method: "DELETE", params: { moduleId: id } }))).status).toBe(204);
    expect((await call("enablement", req(t))).jsonBody.completed).toEqual([]);
    expect((await call("enablementComplete", req(t, { method: "PUT", params: { moduleId: "m-made-up" } }))).status).toBe(404);
  });
});
