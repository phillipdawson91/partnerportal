import { describe, expect, it } from "vitest";
import { topicFor } from "./Illustrations";

const t = (title: string, type: Parameters<typeof topicFor>[0]["type"] = "Sales and product info") => topicFor({ title, type });

describe("card illustrations follow the document's topic", () => {
  it("matches the reference set", () => {
    expect(t("Activating Card Payments")).toBe("card");
    expect(t("Adding Payment Links to Sales Invoices")).toBe("link");
    expect(t("How to Handle Chargebacks")).toBe("shield");
    expect(t("Payouts in Business Central")).toBe("burst");
  });
  it("does not confuse words inside other words or topics", () => {
    expect(t("Partner battlecard - Yavrio vs Continia")).toBe("target");
    expect(t("Demo: treasury management")).toBe("play");
    expect(t("Yavrio UK Price List")).toBe("price");
    expect(t("Create a new Direct Debit mandate in Business Central")).toBe("recurring");
  });
  it("falls back to the category when the title says nothing specific", () => {
    expect(t("Untitled", "Legal")).toBe("legal");
    expect(t("Untitled", "Customer stories")).toBe("star");
  });
});
