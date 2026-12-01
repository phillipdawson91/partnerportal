import { describe, expect, it } from "vitest";
import { classifyLink, formatFor, inferErp, inferRegions, inferType, isHiddenName, parseUrlFile, titleFromFileName } from "../src/lib/catalog.js";

// Real folder and file names from the SharePoint "Partner Portal Assets" library.
describe("catalogue rules on the real library", () => {
  it("cleans numbered, versioned file names into titles", () => {
    expect(titleFromFileName("1. Yavrio Solution Deck.pdf")).toBe("Yavrio Solution Deck");
    expect(titleFromFileName("5.5 Yavrio Cards BC and Finance.pdf")).toBe("Yavrio Cards BC and Finance");
    expect(titleFromFileName("Yavrio BACS Onboarding Guide 2 5.pdf")).toBe("Yavrio BACS Onboarding Guide");
    expect(titleFromFileName("Yavrio User Guide - How To Connect Your Bank 2024 7 1 2.pdf")).toBe("Yavrio User Guide - How To Connect Your Bank");
    expect(titleFromFileName("2026 Partner Agreement.pdf")).toBe("2026 Partner Agreement");
  });

  it("works out the category from file and folder names", () => {
    expect(inferType(["Yavrio Presentations and Information"], "1. Yavrio Solution Deck.pdf")).toBe("Sales and product info");
    expect(inferType(["Yavrio FAQ's and Testimonials"], "Kansas City Chiefs - Yavrio Client Success Story.pdf")).toBe("Customer stories");
    expect(inferType(["Yavrio FAQ's and Testimonials"], "1. Yavrio - Partner FAQs.pdf")).toBe("Sales plays");
    expect(inferType(["Yavrio Presentations and Information", "User Guides"], "How to Reconcile Your Bank Accounts in D365 Business Central Using Yavrio.pdf")).toBe("How-to guides");
    expect(inferType(["Business Central", "3. Pricing & Commercials", "UK Pricing"], "Yavrio BC Pricing.pdf")).toBe("Pricing");
    expect(inferType(["Business Central", "4. Brand Assets"], "Logo pack.zip")).toBe("Brand assets");
    expect(inferType(["Tools"], "yavrio-roi-calculator-portable.html")).toBe("Tools and calculators");
    expect(inferType(["Legal"], "Yavrio Ltd Partner Agreement -2026 v1.3.pdf")).toBe("Legal");
    // Generic words in a file name do not override the folder (found on the real library).
    expect(inferType(["All regions", "How-to guides", "Business Central"], "Add Payment Links to Sales Invoices.docx")).toBe("How-to guides");
    expect(inferType(["All regions", "Brand assets", "Yavrio Backgrounds and Banners"], "Yavrio Dark Deck Title Card.png")).toBe("Brand assets");
    expect(inferType(["Misc"], "Yavrio Product Overview.pdf")).toBe("Sales and product info");
  });

  it("works out the Dynamics product from the folder path", () => {
    expect(inferErp(["Business Central", "2. How-To Guides"], "x.pdf")).toEqual(["Business Central"]);
    expect(inferErp(["Finance", "1. Sales & Product Information"], "x.pdf")).toEqual(["Finance & Operations"]);
    expect(inferErp(["Yavrio Pricing", "F&O Pricing"], "x.pdf")).toEqual(["Finance & Operations"]);
    expect(inferErp(["Yavrio Presentations and Information"], "5.5 Yavrio Cards BC and Finance.pdf")).toEqual(["Business Central", "Finance & Operations"]);
    expect(inferErp(["Yavrio Presentations and Information"], "1. Yavrio Solution Deck.pdf")).toEqual(["Business Central", "Finance & Operations"]);
  });

  it("works out regions from folders and file names, defaulting to everywhere", () => {
    expect(inferRegions(["BC Pricing", "US Pricing"], "x.pdf")).toEqual(["US"]);
    expect(inferRegions(["BC Pricing", "Canada Pricing"], "x.pdf")).toEqual(["Canada"]);
    expect(inferRegions(["User Guides"], "(USA) How to Connect Your Bank Account to Dynamics 365 Business Central.pdf")).toEqual(["US"]);
    expect(inferRegions(["Yavrio Presentations and Information"], "1. Yavrio Solution Deck.pdf")).toHaveLength(5);
  });

  it("keeps drafts and internal material away from partners", () => {
    expect(isHiddenName("CARDS DRAFT")).toBe(true);
    expect(isHiddenName("[INTERNAL!] Bank of America Onboarding Guide.pptx")).toBe(true);
    expect(isHiddenName("Yavrio Competitor Analysis - Internal (read-only).html")).toBe(true);
    expect(isHiddenName("~$Solution Deck.pptx")).toBe(true);
    expect(isHiddenName("Archive")).toBe(true);
    expect(isHiddenName("1. Yavrio Solution Deck.pdf")).toBe(false);
    expect(isHiddenName("Internationalisation guide.pdf")).toBe(false);
  });

  it("recognises formats and link files", () => {
    expect(formatFor("deck.PPTX")).toBe("deck");
    expect(formatFor("Where Yavrio Fits.html")).toBe("link");
    expect(parseUrlFile("[InternetShortcut]\r\nURL=https://app.arcade.software/share/abc\r\n")).toBe("https://app.arcade.software/share/abc");
    expect(parseUrlFile("[InternetShortcut]\nURL=javascript:alert(1)")).toBeNull();
    expect(classifyLink("https://app.arcade.software/share/abc")).toEqual({ format: "demo", type: "Interactive demos" });
    expect(classifyLink("https://www.youtube.com/watch?v=1").format).toBe("video");
  });
});
