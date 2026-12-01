// Demo catalogue. Titles mirror the real "Partner Portal Assets" library in SharePoint so the
// demo looks like the launch. Files are not bundled: in demo mode, opening one shows a notice.
import type { EnablementModule, Erp, Region, Resource, ResourceFormat, ResourceType } from "@/types/portal";

const ALL_ERP: Erp[] = ["Business Central", "Finance & Operations"];
const BC: Erp[] = ["Business Central"];
const FO: Erp[] = ["Finance & Operations"];
const EVERYWHERE: Region[] = ["UK", "EU", "US", "Canada", "Singapore"];

let n = 0;
function res(
  title: string, type: ResourceType, format: ResourceFormat, description: string,
  opts: { erp?: Erp[]; regions?: Region[]; added?: string; updated?: string; featured?: boolean; url?: string } = {},
): Resource {
  n += 1;
  const id = `res-${String(n).padStart(2, "0")}`;
  const demo = format === "demo" || format === "link";
  return {
    id, title, type, format, description,
    erp: opts.erp ?? ALL_ERP, regions: opts.regions ?? EVERYWHERE,
    // Real previews come from SharePoint; the demo shows branded Light Deck covers.
    thumbnailUrl: "",
    viewUrl: opts.url ?? "", downloadUrl: demo ? null : "",
    addedOn: opts.added ?? "2026-03-02", updatedOn: opts.updated ?? opts.added ?? "2026-03-02",
    featured: opts.featured ?? false, managed: !opts.url,
  };
}

export function createMockCatalog(): { resources: Resource[]; modules: EnablementModule[] } {
  n = 0;
  const resources: Resource[] = [
    res("Yavrio Solution Deck", "Sales and product info", "pdf", "The core story: banking, payments and treasury inside Dynamics 365. Start every first meeting here.", { featured: true, updated: "2026-11-18" }),
    res("Partner Activations", "Sales and product info", "pdf", "How partners activate Yavrio with their customer base, with proven campaign ideas.", { featured: true }),
    res("Product Description Overview", "Sales and product info", "pdf", "Every Yavrio product on one page, in plain English."),
    res("Yavrio Brochure (digital)", "Sales and product info", "pdf", "The customer-facing brochure. Safe to send to prospects."),
    res("Yavrio Cards", "Sales and product info", "pdf", "Collect, post and reconcile card payments directly inside Business Central.", { erp: BC, added: "2026-11-20", featured: true }),
    res("Yavrio Cards for Business Central and Finance", "Sales and product info", "pdf", "Card payments across both Dynamics products.", { added: "2026-11-20" }),
    res("Xe International Payments value proposition", "Sales and product info", "pdf", "International payments from Dynamics 365 with Xe.", { regions: ["UK", "EU", "US", "Canada"] }),
    res("Where Yavrio fits: partner guide", "Sales plays", "link", "Banking, payments and treasury options for Business Central and F&O, and where Yavrio is the right answer.", { added: "2026-11-14", featured: true }),
    res("Card payments in Business Central: sales play", "Sales plays", "deck", "Who to target, the questions to ask and the demo flow for card payments.", { erp: BC, added: "2026-11-21" }),
    res("Partner FAQs", "Sales plays", "pdf", "Answers to the questions partners and customers ask most."),
    res("Customer testimonials", "Customer stories", "pdf", "Short quotes you can use in proposals."),
    res("Kansas City Chiefs success story", "Customer stories", "pdf", "How the Chiefs run payments and reconciliation in Business Central.", { regions: ["US", "Canada"], erp: BC }),
    res("Regency Living success story", "Customer stories", "pdf", "Faster month-end with automatic bank reconciliation.", { regions: ["UK", "EU"], erp: BC }),
    res("Swyft Home success story", "Customer stories", "pdf", "Payments and approvals for a fast-growing retailer.", { regions: ["UK", "EU"], erp: BC }),
    res("Demo: bank feeds in Business Central", "Interactive demos", "demo", "A two minute click-through you can share with a prospect.", { erp: BC, url: "https://app.arcade.software" }),
    res("Demo: payment approvals", "Interactive demos", "demo", "Approve and send a payment run without leaving Dynamics.", { url: "https://app.arcade.software" }),
    res("Partner webinar: card payments inside Business Central", "Webinars", "video", "The launch webinar recording with live Q and A.", { erp: BC, added: "2026-04-21" }),
    res("How to connect your bank account (US)", "How-to guides", "pdf", "Step by step for US banks in Business Central.", { erp: BC, regions: ["US"] }),
    res("How to connect your bank", "How-to guides", "pdf", "Step by step for UK and EU banks.", { erp: BC, regions: ["UK", "EU"] }),
    res("How to reconcile your bank accounts", "How-to guides", "pdf", "Reconcile in Business Central using Yavrio.", { erp: BC }),
    res("How to get transactions from the bank", "How-to guides", "pdf", "Pull bank transactions into Dynamics.", { erp: BC }),
    res("How to send payments to your bank", "How-to guides", "pdf", "Send a payment file or Open Banking payment.", { erp: BC }),
    res("Scheduled reconciliation with the Job Queue", "How-to guides", "pdf", "Run reconciliation automatically overnight.", { erp: BC }),
    res("Updating the Yavrio Open Banking app", "How-to guides", "pdf", "Keep the extension current.", { erp: BC }),
    res("Bacs onboarding guide", "How-to guides", "pdf", "What a customer needs for Bacs Direct Debit.", { erp: BC, regions: ["UK"] }),
    res("Pricing: UK", "Pricing", "pdf", "Tiers, add-ons and card processing for the UK.", { regions: ["UK"] }),
    res("Pricing: EU", "Pricing", "pdf", "Tiers and add-ons for the EU.", { regions: ["EU"] }),
    res("Pricing: US", "Pricing", "pdf", "Open Banking and Enhanced Treasury Connection pricing for the US.", { regions: ["US"] }),
    res("Pricing: Canada", "Pricing", "pdf", "Open Banking and Enhanced Treasury Connection pricing for Canada.", { regions: ["Canada"] }),
    res("Pricing: Finance & Operations", "Pricing", "pdf", "Pricing for F&O customers.", { erp: FO }),
    res("ROI calculator", "Tools and calculators", "link", "Work out what fragmented finance is costing a prospect. Share the result with them.", { featured: true }),
    res("Yavrio logos and branding", "Brand assets", "zip", "Approved logos and colours. Do not redraw the logo."),
    res("Product screenshots", "Brand assets", "zip", "Screenshots for proposals and slides."),
    res("Yavrio copy and wording", "Brand assets", "doc", "Approved descriptions and boilerplate for your website and proposals."),
    res("Product videos", "Brand assets", "video", "Short product videos for websites and events."),
    res("Partner agreement (UK, 2026)", "Legal", "pdf", "Current partner programme terms for Yavrio Ltd.", { regions: ["UK", "EU", "Singapore"], added: "2026-10-23" }),
    res("Partner agreement (US, 2026)", "Legal", "pdf", "Current partner programme terms for Yavrio Inc.", { regions: ["US", "Canada"], added: "2026-10-23" }),
    // US and Canada material, mirroring the real Portal Library.
    res("Yavrio Treasury Connect Price List - US", "Pricing", "pdf", "Enhanced Treasury Connection tiers for US banks, in USD.", { regions: ["US"], erp: BC, added: "2026-05-28" }),
    res("Yavrio F&O US Price List", "Pricing", "pdf", "Pricing for Finance & Operations customers in the US.", { regions: ["US"], erp: FO }),
    res("Yavrio BC Price List - Canada", "Pricing", "pdf", "Business Central tiers in CAD.", { regions: ["Canada"], erp: BC }),
    res("Yavrio F&O Price List - Canada", "Pricing", "pdf", "Finance & Operations pricing in CAD.", { regions: ["Canada"], erp: FO }),
    res("Solution overview - Canada", "Sales and product info", "deck", "The Yavrio story for Canadian prospects.", { regions: ["Canada"], added: "2026-02-12" }),
    res("Direct Debits (PAD) in Canada", "Sales and product info", "pdf", "Pre-authorised debits collected and reconciled inside Business Central.", { regions: ["Canada"], erp: BC, added: "2026-09-01" }),
    res("Partner battlecard - Yavrio vs USTPay", "Sales plays", "pdf", "Card acceptance in the US: where Yavrio wins.", { regions: ["US"], erp: BC, added: "2026-07-21" }),
    res("Partner battlecard - Yavrio vs iSolutions", "Sales plays", "pdf", "Cards, ACH and receivables in the US.", { regions: ["US"], added: "2026-07-21" }),
    res("How to send US domestic payments", "How-to guides", "pdf", "ACH and wire payments from Business Central.", { regions: ["US"], erp: BC }),
    res("JPM Premium Treasury - user guide", "How-to guides", "doc", "Set up an Enhanced Treasury Connection with J.P. Morgan.", { regions: ["US"], erp: BC }),
    res("Wells Fargo Premium Treasury Connection and payments - user guide", "How-to guides", "doc", "Set up and pay through Wells Fargo.", { regions: ["US"], erp: BC, added: "2026-02-02" }),
    res("Cards onboarding (US)", "How-to guides", "doc", "What a US merchant needs to start taking cards.", { regions: ["US"], erp: BC, added: "2026-06-25" }),
  ];
  const byTitle = (t: string) => resources.find((r) => r.title === t)!;
  const modules: EnablementModule[] = [
    { id: "m-1", step: 1, title: "Yavrio in 20 minutes", minutes: 20, audience: "Everyone",
      summary: "What Yavrio does, who it is for and why it lives inside Dynamics.",
      resources: [byTitle("Yavrio Solution Deck"), byTitle("Product Description Overview")] },
    { id: "m-2", step: 2, title: "Finding the right customers", minutes: 25, audience: "Sales",
      summary: "Where Yavrio fits, the questions that uncover a need and the stories that win.",
      resources: [byTitle("Where Yavrio fits: partner guide"), byTitle("Partner FAQs"), byTitle("Customer testimonials")] },
    { id: "m-3", step: 3, title: "Showing it working", minutes: 15, audience: "Everyone",
      summary: "Two interactive demos you can run or send to a prospect.",
      resources: [byTitle("Demo: bank feeds in Business Central"), byTitle("Demo: payment approvals")] },
    { id: "m-4", step: 4, title: "Pricing and your commission", minutes: 15, audience: "Sales",
      summary: "How pricing tiers work in your region and how to size a deal.",
      resources: [byTitle("Pricing: UK"), byTitle("Pricing: US"), byTitle("ROI calculator")] },
    { id: "m-5", step: 5, title: "Setting up a customer", minutes: 40, audience: "Presales and consultants",
      summary: "Connect a bank, pull transactions and reconcile in Business Central.",
      resources: [byTitle("How to connect your bank"), byTitle("How to get transactions from the bank"), byTitle("How to reconcile your bank accounts")] },
    { id: "m-6", step: 6, title: "Card payments", minutes: 20, audience: "Everyone",
      summary: "The newest product: card payments posted and reconciled inside Business Central.",
      resources: [byTitle("Yavrio Cards"), byTitle("Partner webinar: card payments inside Business Central"), byTitle("Card payments in Business Central: sales play")] },
  ];
  return { resources, modules };
}
