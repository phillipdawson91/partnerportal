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
    expect(t("Partner battlecard - Yavrio vs Continia")).toBe("knight");
    expect(t("Demo: treasury management")).toBe("play");
    expect(t("Yavrio UK Price List")).toBe("receipt");
    expect(t("Process Card Refunds in Business Central")).toBe("refund");
    expect(t("Use Card Tokenization in Business Central")).toBe("lock");
    expect(t("How to send US domestic payments")).toBe("plane");
    expect(t("Yavrio ROI calculator")).toBe("calculator");
    expect(t("Create a new Direct Debit mandate in Business Central")).toBe("recurring");
  });
  it("covers the library's trickier titles", () => {
    expect(t("Payment rails and limits - Bacs, Faster Payments, SEPA, CHAPS, ACH")).toBe("bulb");
    expect(t("Yavrio - About Us Copy")).toBe("papers");
    expect(t("Yavrio rollup banner")).toBe("flag");
  });
  it("only swaps to an alternate picture when given a seed", () => {
    expect(t("Swyft Home - Yavrio Client Success Story")).toBe("trophy");
    expect(topicFor({ title: "Swyft Home - Yavrio Client Success Story", type: "Customer stories" }, 1 << 23)).toBe("star");
    expect(topicFor({ title: "Yavrio Price List", type: "Pricing" }, 1 << 23)).toBe("receipt");
  });
  it("falls back to the category when the title says nothing specific", () => {
    expect(t("Untitled", "Legal")).toBe("legal");
    expect(t("Untitled", "Customer stories")).toBe("star");
  });
});
