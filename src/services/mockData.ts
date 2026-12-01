import type {
  Campaign, StreakBips, BipsLedger, ReferralFeedback, Agreement, ChatMessage, Journey, NewsItem, Partner, PartnerSummary, Referral, ReferralStage, Resource, Statement, TeamMember,
} from "@/types/portal";

export const NORTHWIND_ID = "p-northwind";

export function createMockDb() {
  const partners: Partner[] = [
    {
      id: NORTHWIND_ID, name: "Northwind Dynamics Ltd", bracket: "C", health: "Good", commissionRate: 0.1,
      referralCommitment: "6 referrals per quarter",
      nextStep: "Complete account mapping with your partner manager so we can agree your referral commitment.",
      manager: { name: "Samantha Felling", email: "samantha.felling@yavr.io", bookingUrl: "https://bookings.cloud.microsoft/book/YavrioSamantha@yavr.io/?ismsaljsauthenabled" },
      emailDomains: ["northwind-dynamics.co.uk", "northwind.com"], territory: "UK",
    },
    ...[
      ["p-contoso", "Contoso Business Solutions", "D", "Meh", "US"],
      ["p-fabrikam", "Fabrikam ERP Partners", "B", "Bad", "UK"],
      ["p-tailspin", "Tailspin Consulting", "A", "Good", "Canada"],
      ["p-adatum", "Adatum Cloud Group", "E", "Good", "EU"],
    ].map(([id = "", name, bracket, health, territory]) => ({ territory,
      id, name, bracket, health, commissionRate: 0.2, referralCommitment: "To be agreed",
      nextStep: "Book your onboarding session.",
      manager: { name: "James Patel", email: "james.patel@yavrio.com", bookingUrl: "https://outlook.office.com/bookwithme/" },
      emailDomains: [`${id.slice(2)}.com`],
    } as Partner)),
  ];

  const journeys: Record<string, Journey> = {
    [NORTHWIND_ID]: {
      current: "Referral received",
      steps: [
        { stage: "Potential", reachedOn: "2026-02-03" }, { stage: "Signed", reachedOn: "2026-03-18" },
        { stage: "Enabled", reachedOn: "2026-04-09" }, { stage: "Referral received", reachedOn: "2026-05-14" },
        { stage: "Activated", reachedOn: null }, { stage: "Consistent", reachedOn: null },
      ],
    },
  };

  const stageOrder: ReferralStage[] = ["Referred", "In discovery", "Proposal sent", "Signed", "Onboarding", "Live"];
  const rows: [string, string, ReferralStage, string, string][] = [
    ["Alpine Ski House", "alpineskihouse.com", "Live", "2025-09-12", "Emma Hughes"],
    ["Blue Yonder Airlines", "blueyonderairlines.com", "Live", "2025-11-03", "Tom Reid"],
    ["Coho Winery", "cohowinery.com", "Onboarding", "2026-02-20", "Emma Hughes"],
    ["Fourth Coffee", "fourthcoffee.com", "Signed", "2026-04-02", "Priya Shah"],
    ["Graphic Design Institute", "graphicdesigninstitute.com", "Proposal sent", "2026-05-14", "Tom Reid"],
    ["Humongous Insurance", "humongousinsurance.com", "Proposal sent", "2026-06-21", "Emma Hughes"],
    ["Litware Inc", "litwareinc.com", "In discovery", "2026-10-06", "Priya Shah"],
    ["Lucerne Publishing", "lucernepublishing.com", "In discovery", "2026-08-15", "Tom Reid"],
    ["Margie's Travel", "margiestravel.com", "Referred", "2026-10-02", "Emma Hughes"],
    ["Proseware Ltd", "proseware.com", "Referred", "2026-10-19", "Priya Shah"],
    ["Wide World Importers", "wideworldimporters.com", "Referred", "2026-11-04", "Tom Reid"],
    ["Trey Research", "treyresearch.net", "Closed lost", "2026-03-11", "Emma Hughes"],
  ];
  const add = (d: string, days: number) => new Date(new Date(d).getTime() + days * 864e5).toISOString().slice(0, 10);
  const referrals: Record<string, Referral[]> = {
    [NORTHWIND_ID]: rows.map(([customer, website, stage, on, by], i) => {
      const idx = stage === "Closed lost" ? 1 : stageOrder.indexOf(stage);
      const timeline = stageOrder.slice(0, idx + 1).map((s, k) => ({ stage: s, date: add(on, k * 21) }));
      if (stage === "Closed lost") timeline.push({ stage, date: add(on, 45) });
      return {
        id: `r-${i + 1}`, reference: `YAV-${String(2400 + i)}`, customer, website, referredOn: on, referredBy: by, stage,
        lastUpdate: timeline[timeline.length - 1]!.date,
        expectedGoLive: stage === "Closed lost" ? null : stage === "Live" ? timeline[timeline.length - 1]!.date : add(on, 150),
        erp: i % 3 === 0 ? "Finance & Operations" : "Business Central",
        products: (["Bank feeds", "Payments", "Payment approvals", "Bank reconciliation", "Card payments", "Treasury management"] as const).slice(0, 2 + (i % 4)),
        banks: [
          { name: "Barclays", country: "UK", accounts: 3, connectionType: "Open Banking" },
          ...(i % 2 ? [{ name: "JPMorgan Chase", country: "US", accounts: 2, connectionType: "Enhanced Treasury Connection" as const }] : []),
        ],
        timeline,
      } satisfies Referral;
    }),
  };
  // Blue Yonder went live this quarter.
  const by = referrals[NORTHWIND_ID]!.find((r) => r.customer === "Blue Yonder Airlines")!;
  by.timeline[by.timeline.length - 1]!.date = "2026-10-14"; by.lastUpdate = "2026-10-14"; by.expectedGoLive = "2026-10-14";

  const team: Record<string, TeamMember[]> = {
    [NORTHWIND_ID]: [
      { id: "u-1", name: "Emma Hughes", email: "emma.hughes@northwind-dynamics.co.uk", role: "Admin", jobRole: "Partner lead", lastSignIn: "2026-11-10T16:20:00Z" },
      { id: "u-2", name: "Tom Reid", email: "tom.reid@northwind-dynamics.co.uk", role: "Member", jobRole: "Sales", lastSignIn: "2026-11-07T09:05:00Z" },
      { id: "u-3", name: "Priya Shah", email: "priya.shah@northwind-dynamics.co.uk", role: "Member", jobRole: "Presales", lastSignIn: null },
      { id: "u-4", name: "Sam Okafor", email: "sam.okafor@northwind-dynamics.co.uk", role: "Member", jobRole: "Consultant", lastSignIn: "2026-11-03T11:40:00Z" },
    ],
  };

  const agreements: Record<string, Agreement> = {
    [NORTHWIND_ID]: { status: "Signed", signedOn: "2026-03-18", downloadUrl: "https://yavrio.blob.core.windows.net/agreements/northwind-signed.pdf", commissionRate: 0.1, referralCommitment: "6 referrals per quarter" },
  };

  const statements: Record<string, Statement[]> = {
    [NORTHWIND_ID]: ["2026-10", "2026-09", "2026-08", "2026-07", "2026-06"].map((m, i) => ({
      id: `s-${m}`, month: m, amount: [412.6, 398.2, 371.9, 289.5, 214.0][i] ?? 0, currency: "GBP" as const,
      url: `https://yavrio.blob.core.windows.net/statements/northwind-${m}.pdf`,
    })),
  };

  const news: NewsItem[] = [
    { id: "n-1", title: "Fraud is now live for UK customers", summary: "Check payee details before money leaves the account. Available in Business Central today.", date: "2026-11-03", url: "https://yavrio.com/news" },
    { id: "n-2", title: "New Canadian bank connections", summary: "Five more Canadian banks now support Open Banking connections.", date: "2026-10-21", url: "https://yavrio.com/news" },
    { id: "n-3", title: "Partner webinar: selling payment approvals", summary: "Join us on 26 November for a 30 minute session with live Q and A.", date: "2026-10-09", url: "https://yavrio.com/news" },
  ];

  const blob = "https://yavrio.blob.core.windows.net/resources";
  const THUMBS: Record<Resource["type"], string> = {
    "Sales and product info": "/thumbnails/sales.jpg", "Interactive demos": "/thumbnails/demo.jpg",
    "How-to guides": "/thumbnails/guide.jpg", Pricing: "/thumbnails/pricing.jpg", "Brand assets": "/thumbnails/brand.jpg",
  };
  const r = (id: number, title: string, type: Resource["type"], erp: Resource["erp"], regions: Resource["regions"], demo = false): Resource => ({
    id: `res-${id}`, title, type, erp, regions,
    thumbnailUrl: THUMBS[type],
    viewUrl: demo ? `https://app.arcade.software/share/yavrio-${id}` : `${blob}/${id}.pdf`,
    downloadUrl: demo ? null : `${blob}/${id}.pdf`,
  });
  const BC: Resource["erp"] = ["Business Central"], ALL: Resource["erp"] = ["Business Central", "Finance & Operations"];
  const resources: Resource[] = [
    r(1, "Solution deck", "Sales and product info", ALL, ["UK", "EU", "US", "Canada", "Singapore"]),
    r(2, "Product overview", "Sales and product info", ALL, ["UK", "EU", "US", "Canada"]),
    r(3, "Payments brochure", "Sales and product info", BC, ["UK", "EU"]),
    r(4, "Product cards", "Sales and product info", ALL, ["UK", "US"]),
    r(5, "Direct Debit one pager", "Sales and product info", BC, ["UK"]),
    r(6, "Approval workflows overview", "Sales and product info", ALL, ["UK", "EU", "US", "Canada"]),
    r(7, "Demo: bank feeds in Business Central", "Interactive demos", BC, ["UK", "EU", "US", "Canada", "Singapore"], true),
    r(8, "Demo: payment approvals", "Interactive demos", ALL, ["UK", "US"], true),
    r(9, "Demo: treasury dashboard", "Interactive demos", ["Finance & Operations"], ["UK", "US", "Canada"], true),
    r(10, "How to connect a bank", "How-to guides", ALL, ["UK", "EU", "US", "Canada", "Singapore"]),
    r(11, "How to reconcile", "How-to guides", ALL, ["UK", "EU", "US", "Canada"]),
    r(12, "How to send payments", "How-to guides", BC, ["UK", "EU", "US"]),
    r(13, "How to take card payments", "How-to guides", BC, ["UK", "US"]),
    r(14, "How to set up Direct Debit", "How-to guides", BC, ["UK"]),
    r(15, "Pricing: UK", "Pricing", ALL, ["UK"]),
    r(16, "Pricing: US", "Pricing", ALL, ["US"]),
    r(17, "Pricing: Canada", "Pricing", ALL, ["Canada"]),
    r(18, "Yavrio logos", "Brand assets", ALL, ["UK", "EU", "US", "Canada", "Singapore"]),
    r(19, "Product screenshots", "Brand assets", ALL, ["UK", "EU", "US", "Canada", "Singapore"]),
    r(20, "Product videos", "Brand assets", ALL, ["UK", "EU", "US", "Canada", "Singapore"]),
  ];

  const chats: Record<string, ChatMessage[]> = {
    [NORTHWIND_ID]: [{ id: "c-0", from: "yavrio", author: "Samantha Felling", text: "Hi, I'm your partner manager. Message me here any time.", sentAt: "2026-11-02T10:00:00Z" }],
  };

  const N = referrals[NORTHWIND_ID]!;
  const bips: Record<string, BipsLedger> = {
    [NORTHWIND_ID]: {
      events: [
        { id: "b-1", activity: "agreement_signed", bips: 1000, date: "2026-03-18", note: "Partner agreement signed", status: "Awarded", memberName: "Emma Hughes" },
        { id: "b-2", activity: "enabled", bips: 750, date: "2026-04-09", note: "Onboarding complete", status: "Awarded", memberName: "Emma Hughes" },
        { id: "b-3", activity: "first_referral", bips: 750, date: "2025-09-12", note: "Alpine Ski House", referralId: "r-1", status: "Awarded", memberName: "Emma Hughes" },
        // Wide World Importers was referred during the Double Bips campaign.
        ...N.map((r) => { const boosted = r.referredOn >= "2026-11-01"; return { id: `b-r-${r.id}`, activity: "referral_received" as const, bips: boosted ? 300 : 150, date: r.referredOn, note: r.customer, referralId: r.id, status: "Awarded" as const, memberName: r.referredBy, boosted }; }),
        { id: "b-s3", activity: "streak_3", bips: 300, date: "2026-10-31", note: "3 months in a row", status: "Awarded" },
        ...([["2026-10", "r-1", 25], ["2026-09", "r-2", 25]] as const).map(([m, rid, bips]) => ({
          id: `b-v-${m}`, activity: "processing_volume" as const, bips, date: `${m}-28`, referralId: rid,
          note: `Processing volume: ${N.find((r) => r.id === rid)?.customer ?? "your live customers"}`, status: "Awarded" as const,
        })),
        { id: "b-4", activity: "linkedin_announcement", bips: 500, date: "2026-11-06", note: "Partnership post", status: "Pending", memberName: "Tom Reid", url: "https://www.linkedin.com/feed/" },
      ],
      redemptions: [{ id: "x-1", rewardId: "coffee-25", rewardName: "Coffee voucher £25", bips: 300, date: "2026-06-02", status: "Fulfilled" }],
    },
    "p-contoso": {
      events: [
        { id: "b-c1", activity: "agreement_signed", bips: 1000, date: "2026-05-02", note: "Partner agreement signed", status: "Awarded" },
        { id: "b-c2", activity: "case_study", bips: 400, date: "2026-11-08", note: "Joint story draft", status: "Pending", url: "https://contoso.com/stories" },
      ],
      redemptions: [{ id: "x-c1", rewardId: "coffee-25", rewardName: "Coffee voucher £25", bips: 300, date: "2026-11-09", status: "Requested" }],
    },
  };

  const feedback: Record<string, ReferralFeedback[]> = {
    [NORTHWIND_ID]: [{ id: "f-1", referralId: "r-6", reference: "YAV-2405", customer: "Humongous Insurance", kind: "Timing has changed", text: "They want to wait until their new finance director starts in January.", author: "Emma Hughes", date: "2026-11-05" }],
  };

  const summaries = (): PartnerSummary[] =>
    partners.map((p, i) => ({
      id: p.id, name: p.name, bracket: p.bracket, health: p.health,
      stage: journeys[p.id]?.current ?? (["Signed", "Enabled", "Potential", "Activated"] as const)[i % 4]!,
      referralsThisQuarter: p.id === NORTHWIND_ID ? 4 : i,
    }));

  // Processing volume this month and the monthly goal, per partner.
  const growth: Record<string, { volume: number; goal: number }> = { [NORTHWIND_ID]: { volume: 1_400_000, goal: 2_000_000 } };
  const streakBips: StreakBips = { 3: 300, 6: 750, 12: 1500 };
  const campaigns: Campaign[] = [
    { id: "cmp-1", name: "Double Bips November", description: "Every referral earns double Bips until 23 November.", start: "2026-11-01", end: "2026-11-23", eligibility: { kind: "all" }, boost: { kind: "multiplier", factor: 2 } },
    { id: "cmp-2", name: "Canada launch", description: "Refer a Canadian customer for a bonus.", start: "2026-11-01", end: "2026-12-31", eligibility: { kind: "territory", territories: ["Canada"] }, boost: { kind: "bonus", mission: "Refer a Canadian customer", bips: 500 } },
  ];

  return { growth, streakBips, campaigns, partners, journeys, referrals, team, agreements, statements, news, resources, chats, bips, feedback, summaries };
}
