// The portal's launch endpoints (see handover/API-CONTRACT.md for the full contract).
// Every handler verifies the Microsoft token first; nothing trusts the browser for role or partner.
import { app, type HttpRequest } from "@azure/functions";
import { requireActive, resolveCaller } from "../lib/auth.js";
import { getCatalog, publicResource } from "../lib/catalog.js";
import { config } from "../lib/config.js";
import { completedModules, createAccessRequest, setModuleComplete, suggestPartnerByDomain } from "../lib/directory.js";
import { graph } from "../lib/graph.js";
import { ApiError, handler, json, noContent, readJson, track } from "../lib/http.js";
import type { ResourceLink } from "../lib/types.js";

// GET /api/me: who is signed in, their role, partner and access state.
app.http("me", {
  methods: ["GET"], route: "me", authLevel: "anonymous",
  handler: handler(async (req) => {
    const c = await resolveCaller(req);
    const ownPartner = c.role === "yavrio_staff" ? null : c.partner;
    return json({ id: c.id.oid, name: c.id.name, email: c.id.email, role: c.role, partnerId: ownPartner?.partnerId ?? null, access: c.access });
  }),
});

// GET /api/partner: the acting partner's public profile (manager, territory, commission).
app.http("partner", {
  methods: ["GET"], route: "partner", authLevel: "anonymous",
  handler: handler(async (req) => {
    const c = await requireActive(req);
    const p = c.partner;
    if (!p) throw new ApiError(404, "Choose a partner to view first.");
    return json({
      id: p.partnerId, name: p.name, bracket: p.bracket, health: "Good", commissionRate: p.commissionRate,
      referralCommitment: p.referralCommitment, nextStep: "", manager: p.manager, emailDomains: p.emailDomains, territory: p.territory,
    });
  }),
});

// GET /api/resources/manifest: everything partners can see.
app.http("resourcesManifest", {
  methods: ["GET"], route: "resources/manifest", authLevel: "anonymous",
  handler: handler(async (req) => {
    await requireActive(req);
    const { resources } = await getCatalog();
    return json(resources.map(publicResource));
  }),
});

const PREVIEWABLE = new Set(["pdf", "deck", "doc", "sheet", "image", "video", "link"]);

// GET /api/resources/{id}/link?kind=view|download: a short-lived link for one file.
// Only ids that are in the partner catalogue work, so nobody can reach other SharePoint files.
app.http("resourceLink", {
  methods: ["GET"], route: "resources/{id}/link", authLevel: "anonymous",
  handler: handler(async (req, ctx) => {
    const c = await requireActive(req);
    const kind = req.query.get("kind") === "download" ? "download" : "view";
    const entry = (await getCatalog()).byId.get(req.params["id"] ?? "");
    if (!entry) throw new ApiError(404, "We could not find that.");
    track(ctx, "resource_opened", { kind, resourceId: entry.id, title: entry.title, type: entry.type, userId: c.id.oid, tenantId: c.id.tid, partnerId: c.partner?.partnerId, staff: c.role === "yavrio_staff" });

    if (!entry.managed) return json({ url: entry.viewUrl, embed: false } satisfies ResourceLink);
    const item = `/drives/${config.resourceDriveId}/items/${entry.driveItemId}`;
    if (kind === "view" && PREVIEWABLE.has(entry.format ?? "other")) {
      try {
        const p = await graph<{ getUrl?: string }>(`${item}/preview`, { method: "POST", body: "{}" });
        if (p.getUrl) return json({ url: p.getUrl, embed: true } satisfies ResourceLink);
      } catch (e) {
        ctx.warn("Preview unavailable, falling back to download link", e);
      }
    }
    const d = await graph<{ "@microsoft.graph.downloadUrl"?: string }>(`${item}?$select=id,@microsoft.graph.downloadUrl`);
    const url = d["@microsoft.graph.downloadUrl"];
    if (!url) throw new ApiError(404, "We could not find that.");
    return json({ url, embed: false } satisfies ResourceLink);
  }),
});

// GET /api/enablement: the learning path and what this person has completed.
app.http("enablement", {
  methods: ["GET"], route: "enablement", authLevel: "anonymous",
  handler: handler(async (req) => {
    const c = await requireActive(req);
    const [{ modules }, done] = await Promise.all([getCatalog(), completedModules(c.id.oid)]);
    const ids = new Set(modules.map((m) => m.id));
    return json({
      modules: modules.map((m) => ({ ...m, resources: m.resources.map(publicResource) })),
      completed: [...new Set(done.map((d) => d.moduleId))].filter((id) => ids.has(id)),
    });
  }),
});

// PUT|DELETE /api/enablement/{moduleId}/complete: tick or untick a module for the signed-in person.
app.http("enablementComplete", {
  methods: ["PUT", "DELETE"], route: "enablement/{moduleId}/complete", authLevel: "anonymous",
  handler: handler(async (req: HttpRequest, ctx) => {
    const c = await requireActive(req);
    const moduleId = req.params["moduleId"] ?? "";
    if (!(await getCatalog()).modules.some((m) => m.id === moduleId)) throw new ApiError(404, "We could not find that.");
    const done = req.method === "PUT";
    await setModuleComplete(c.id.oid, c.id.email, c.partner?.partnerId ?? null, moduleId, done);
    track(ctx, done ? "module_completed" : "module_reopened", { moduleId, userId: c.id.oid, partnerId: c.partner?.partnerId });
    return noContent();
  }),
});

// POST /api/access-requests: someone from an unlinked firm asks for access. Staff approve in SharePoint.
app.http("accessRequests", {
  methods: ["POST"], route: "access-requests", authLevel: "anonymous",
  handler: handler(async (req, ctx) => {
    const c = await resolveCaller(req);
    if (c.access === "active") return noContent();
    if (c.access === "requested") return noContent();
    const body = await readJson<{ company?: unknown; jobTitle?: unknown; note?: unknown }>(req);
    const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
    const company = clean(body.company, 120), jobTitle = clean(body.jobTitle, 80), note = clean(body.note, 500);
    if (!company || !jobTitle) throw new ApiError(400, "Please add your company and job title.");
    const suggested = await suggestPartnerByDomain(c.id.email);
    await createAccessRequest({ oid: c.id.oid, tid: c.id.tid, name: c.id.name, email: c.id.email, company, jobTitle, note, suggestedPartner: suggested?.name ?? "" });
    track(ctx, "access_requested", { userId: c.id.oid, tenantId: c.id.tid, company, suggestedPartner: suggested?.partnerId });
    if (config.accessRequestWebhookUrl) {
      // Best effort: tell the partner team in Teams via a Power Automate workflow.
      await fetch(config.accessRequestWebhookUrl, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: c.id.name, email: c.id.email, company, jobTitle, note, tenantId: c.id.tid, suggestedPartner: suggested?.name ?? "" }),
      }).catch((e) => ctx.warn("Access request webhook failed", e));
    }
    return noContent();
  }),
});
