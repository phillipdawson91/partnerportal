// Verifies the Microsoft access token the portal sends and works out who the caller is.
// The browser's say-so is never trusted: role and partner come from this server only.
import type { HttpRequest } from "@azure/functions";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { config } from "./config.js";
import { ApiError } from "./http.js";
import { findPartnerById, findPartnerForUser, hasPendingRequest, type PartnerRecord } from "./directory.js";

const jwks = createRemoteJWKSet(new URL("https://login.microsoftonline.com/common/discovery/v2.0/keys"));

export interface Identity { oid: string; tid: string; name: string; email: string; roles: string[] }

interface MsClaims extends JWTPayload {
  oid?: string; tid?: string; scp?: string; roles?: string[]; name?: string;
  preferred_username?: string; upn?: string; email?: string; ver?: string;
}

/** Issuer must belong to the tenant named inside the token (multi-tenant app). */
export function issuerMatchesTenant(iss: string | undefined, tid: string | undefined): boolean {
  if (!iss || !tid || !/^[0-9a-f-]{36}$/i.test(tid)) return false;
  return iss === `https://login.microsoftonline.com/${tid}/v2.0` || iss === `https://sts.windows.net/${tid}/`;
}

export function bearer(req: HttpRequest): string {
  // Static Web Apps can reserve Authorization for its own auth, so the portal also sends x-portal-authorization.
  const raw = req.headers.get("x-portal-authorization") ?? req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(raw);
  if (!m?.[1]) throw new ApiError(401, "Please sign in.");
  return m[1];
}

export async function verify(req: HttpRequest): Promise<Identity> {
  let claims: MsClaims;
  try {
    ({ payload: claims } = await jwtVerify<MsClaims>(bearer(req), jwks, { audience: config.audiences, clockTolerance: 60 }));
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(401, "Your session has ended. Please sign in again.");
  }
  if (!issuerMatchesTenant(claims.iss, claims.tid)) throw new ApiError(401, "Your session has ended. Please sign in again.");
  const scopes = (claims.scp ?? "").split(" ");
  if (!scopes.includes(config.scopeName)) throw new ApiError(403, "You do not have access to this.");
  const email = (claims.preferred_username ?? claims.upn ?? claims.email ?? "").toLowerCase();
  if (!claims.oid || !email) throw new ApiError(401, "Please sign in.");
  return { oid: claims.oid, tid: claims.tid!, name: claims.name ?? email, email, roles: claims.roles ?? [] };
}

export type Role = "partner_admin" | "partner_member" | "yavrio_staff";
export interface Caller {
  id: Identity;
  role: Role;
  /** The partner the caller acts for: their own firm, or for staff the partner they chose to view. */
  partner: PartnerRecord | null;
  access: "active" | "none" | "requested";
}

export function isStaff(id: Identity): boolean {
  if (id.tid !== config.yavrioTenantId) return false;
  return !config.staffAppRole || id.roles.includes(config.staffAppRole);
}

/** Who is calling, and as which partner. Staff may view as a partner with x-act-as-partner. */
export async function resolveCaller(req: HttpRequest): Promise<Caller> {
  const id = await verify(req);
  if (isStaff(id)) {
    const actAs = req.headers.get("x-act-as-partner");
    const partner = actAs ? await findPartnerById(actAs) : null;
    if (actAs && !partner) throw new ApiError(404, "We could not find that.");
    return { id, role: "yavrio_staff", partner, access: "active" };
  }
  const partner = await findPartnerForUser(id.tid, id.email);
  if (!partner) return { id, role: "partner_member", partner: null, access: (await hasPendingRequest(id.oid)) ? "requested" : "none" };
  const admin = partner.admins.includes(id.email);
  return { id, role: admin ? "partner_admin" : "partner_member", partner, access: "active" };
}

/** For endpoints that need a linked partner user or staff. */
export async function requireActive(req: HttpRequest): Promise<Caller> {
  const c = await resolveCaller(req);
  if (c.access !== "active") throw new ApiError(403, "You do not have access to this.");
  return c;
}
