import { describe, expect, it } from "vitest";
import { issuerMatchesTenant } from "../src/lib/auth.js";
import { matchPartner, toPartner } from "../src/lib/directory.js";

const TID = "11111111-2222-3333-4444-555555555555";
const partner = toPartner({ id: "7", fields: {
  Title: "Northwind Dynamics Ltd", PartnerId: "p-northwind", TenantIds: TID.toUpperCase(), EmailDomains: "northwind-dynamics.co.uk",
  Admins: "Emma.Hughes@northwind-dynamics.co.uk", Territory: "UK", Bracket: "C Mid", CommissionRate: 10, Status: "Active",
  ManagerName: "Samantha Felling", ManagerEmail: "samantha.felling@yavr.io",
} });

describe("partner directory", () => {
  it("reads a SharePoint list row", () => {
    expect(partner.partnerId).toBe("p-northwind");
    expect(partner.bracket).toBe("C");
    expect(partner.commissionRate).toBe(0.1);
    expect(partner.admins).toEqual(["emma.hughes@northwind-dynamics.co.uk"]);
  });
  it("links people by Microsoft tenant id, never by email domain alone", () => {
    expect(matchPartner([partner], TID)?.name).toBe("Northwind Dynamics Ltd");
    expect(matchPartner([partner], "99999999-2222-3333-4444-555555555555")).toBeNull();
  });
  it("ignores paused partners", () => {
    expect(matchPartner([{ ...partner, status: "Paused" }], TID)).toBeNull();
  });
});

describe("token issuer", () => {
  it("must be the tenant named in the token", () => {
    expect(issuerMatchesTenant(`https://login.microsoftonline.com/${TID}/v2.0`, TID)).toBe(true);
    expect(issuerMatchesTenant(`https://sts.windows.net/${TID}/`, TID)).toBe(true);
    expect(issuerMatchesTenant(`https://login.microsoftonline.com/${TID}/v2.0`, "99999999-2222-3333-4444-555555555555")).toBe(false);
    expect(issuerMatchesTenant("https://evil.example/v2.0", TID)).toBe(false);
  });
});

import { commission } from "../src/lib/directory.js";
describe("commission column", () => {
  it("accepts fractions or percentages", () => {
    expect(commission(0.1)).toBe(0.1); expect(commission(10)).toBe(0.1);
    expect(commission(0.2)).toBe(0.2); expect(commission("20")).toBe(0.2);
    expect(commission("")).toBe(0.1);
  });
});
