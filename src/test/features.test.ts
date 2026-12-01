import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { ALL_FEATURES, featureForPath, landingPath, parseFeatures } from "@/config/features";
import { NAV_ITEMS, visibleNavItems } from "@/config/nav";

describe("feature switches", () => {
  it("turns everything on by default so the demo shows every screen", () => {
    expect([...parseFeatures(undefined)].sort()).toEqual([...ALL_FEATURES].sort());
    expect(parseFeatures("all").size).toBe(ALL_FEATURES.length);
  });

  it("launch mode is the collateral hub: resources, enablement, help and the external referral link", () => {
    const launch = parseFeatures("launch");
    expect([...launch].sort()).toEqual(["enablement", "help", "refer", "regions", "resources"]);
    expect(visibleNavItems(launch).map((i) => i.title)).toEqual(["Refer a customer", "Resources", "Your region", "Enablement", "Help"]);
  });

  it("ignores unknown names and never ships without resources", () => {
    expect([...parseFeatures("help, nonsense")].sort()).toEqual(["help", "resources"]);
  });

  it("sends switched-off pages, including child pages, to the landing page", () => {
    const launch = parseFeatures("launch");
    expect(featureForPath("/earnings", launch)).toEqual({ feature: "earnings", on: false });
    expect(featureForPath("/referrals/REF-1", launch)?.on).toBe(false);
    expect(featureForPath("/resources", launch)?.on).toBe(true);
    expect(featureForPath("/refer", launch)).toBeNull();
    expect(featureForPath("/regions/canada", launch)?.on).toBe(true);
    expect(featureForPath("/regions/us", parseFeatures("resources"))?.on).toBe(false);
    expect(landingPath(false, launch)).toBe("/resources");
    expect(landingPath(true, launch)).toBe("/resources");
  });

  it("keeps the original landing pages when everything is on", () => {
    const all = parseFeatures("all");
    expect(landingPath(false, all)).toBe("/home");
    expect(landingPath(true, all)).toBe("/admin");
  });

  it("gives every nav item a real page and a feature", () => {
    const r = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const i of NAV_ITEMS) {
      expect(ALL_FEATURES).toContain(i.feature);
      if (!i.external) expect(r.matchRoutes(i.url).at(-1)?.routeId, i.url).not.toBe(rootRouteId);
    }
  });
});
