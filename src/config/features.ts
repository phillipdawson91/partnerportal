import type { InternalPath } from "./nav";

/**
 * Which parts of the portal are switched on. Lets us launch the collateral and
 * enablement hub before the CRM-backed pages (referrals, earnings, Bips) have a real API.
 *
 * VITE_FEATURES: "all" (default) or a comma list, e.g. "resources,enablement,help".
 * Demo/mock mode defaults to "all" so every screen can still be shown.
 */
export type Feature =
  | "home" | "journey" | "refer" | "referrals" | "earnings" | "reports" | "rewards"
  | "resources" | "regions" | "enablement" | "agreement" | "team" | "help" | "chat" | "admin";

export const ALL_FEATURES: Feature[] = [
  "home", "journey", "refer", "referrals", "earnings", "reports", "rewards",
  "resources", "regions", "enablement", "agreement", "team", "help", "chat", "admin",
];

/** The first public launch: collateral, enablement and help only. */
export const LAUNCH_FEATURES: Feature[] = ["resources", "regions", "enablement", "help", "refer"];

export function parseFeatures(raw: string | undefined): Set<Feature> {
  const value = (raw ?? "all").trim().toLowerCase();
  if (!value || value === "all") return new Set(ALL_FEATURES);
  if (value === "launch") return new Set(LAUNCH_FEATURES);
  const known = new Set<string>(ALL_FEATURES);
  const picked = value.split(",").map((s) => s.trim()).filter((s): s is Feature => known.has(s));
  // Resources is the heart of the portal; never ship without it.
  return new Set<Feature>(["resources", ...picked]);
}

export const FEATURES = parseFeatures(import.meta.env.VITE_FEATURES);
export const isOn = (f: Feature) => FEATURES.has(f);

/** Which feature owns each in-app page. Pages not listed are always on. */
export const PAGE_FEATURE: Record<InternalPath, Feature> = {
  "/home": "home", "/journey": "journey", "/referrals": "referrals", "/earnings": "earnings", "/reports": "reports",
  "/rewards": "rewards", "/resources": "resources", "/regions": "regions", "/enablement": "enablement", "/agreement": "agreement",
  "/team": "team", "/help": "help", "/admin": "admin",
};

/** The page whose feature owns `path`, or null for pages that are always available. */
export function featureForPath(path: string, features: Set<Feature> = FEATURES): { feature: Feature; on: boolean } | null {
  const hit = (Object.keys(PAGE_FEATURE) as InternalPath[]).find((p) => path === p || path.startsWith(`${p}/`));
  if (!hit) return null;
  const feature = PAGE_FEATURE[hit];
  return { feature, on: features.has(feature) };
}

/** Where someone lands after sign-in. */
export function landingPath(isStaff: boolean, features: Set<Feature> = FEATURES): InternalPath {
  if (isStaff && features.has("admin")) return "/admin";
  if (features.has("home")) return "/home";
  // The regional hub has the partner's prices, regional material and contact: fewest clicks to most tasks.
  return features.has("regions") ? "/regions" : "/resources";
}
