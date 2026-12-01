import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { NAV_ITEMS, isNavItemActive } from "@/config/nav";

const router = () => createRouter({ routeTree, context: { queryClient: new QueryClient() } });
const item = (title: string) => NAV_ITEMS.find((i) => i.title === title)!;

describe("Sidebar navigation", () => {
  it("sends Refer a customer to the Statement of Requirements page", () => {
    const refer = item("Refer a customer");
    expect(refer.external).toBe(true);
    expect(refer.url).toBe("https://www.yavr.io/statement-of-requirements");
  });

  it("keeps every other nav item inside the portal", () => {
    expect(NAV_ITEMS.filter((i) => i.external).map((i) => i.title)).toEqual(["Refer a customer"]);
    expect(NAV_ITEMS.filter((i) => !i.external).map((i) => i.url)).not.toContain("/refer");
  });

  it("matches a real page for every internal nav item, including My referrals", () => {
    const r = router();
    for (const i of NAV_ITEMS.filter((i) => !i.external)) {
      expect(r.matchRoutes(i.url).at(-1)?.routeId, i.url).not.toBe(rootRouteId);
    }
  });

  it("still resolves an old /refer link instead of showing not found", () => {
    expect(router().matchRoutes("/refer").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("highlights only the internal page the partner is on", () => {
    expect(isNavItemActive("/referrals", item("Refer a customer"))).toBe(false);
    expect(isNavItemActive("/referrals", item("My referrals"))).toBe(true);
    expect(isNavItemActive("/referrals/REF-1", item("My referrals"))).toBe(true);
    expect(isNavItemActive("/earnings", item("Reports"))).toBe(false);
    expect(isNavItemActive("/resources", item("Library"))).toBe(true);
    expect(isNavItemActive("/home", item("Home"))).toBe(true);
    expect(isNavItemActive("/journey", item("Journey"))).toBe(true);
  });
});
