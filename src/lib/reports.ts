import type { Product, Referral } from "@/types/portal";

export type Family = "Connectivity" | "AP" | "AR" | "Treasury";
export const FAMILIES: Family[] = ["Connectivity", "AP", "AR", "Treasury"];
export const FAMILY_OF: Record<Product, Family> = {
  "Bank feeds": "Connectivity", "Bank reconciliation": "Connectivity",
  Payments: "AP", "Payment approvals": "AP", Fraud: "AP",
  "Direct Debit": "AR", "Card payments": "AR",
  "Treasury management": "Treasury",
};

export const quarterOf = (date: string) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()} Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
};

/** The last `n` quarters ending with the quarter containing `now`, oldest first. */
export function lastQuarters(now: Date, n: number): string[] {
  const out: string[] = [];
  let y = now.getUTCFullYear(), q = Math.floor(now.getUTCMonth() / 3);
  for (let i = 0; i < n; i++) {
    out.unshift(`${y} Q${q + 1}`);
    if (--q < 0) { q = 3; y--; }
  }
  return out;
}

export const soldOn = (r: Referral) => r.timeline.find((t) => t.stage === "Signed")?.date ?? null;
export const familiesOf = (r: Referral) => Array.from(new Set(r.products.map((p) => FAMILY_OF[p])));

export interface QuarterRow { quarter: string; referred: number; sold: number; lost: number; cumulativeSold: number; byFamily: Record<Family, number> }

const zero = (): Record<Family, number> => ({ Connectivity: 0, AP: 0, AR: 0, Treasury: 0 });

/** Deals referred, sold (reached Signed) and lost per quarter. A sold deal counts once in each family it includes. */
export function quarterlyReport(refs: Referral[], quarters: string[]): QuarterRow[] {
  const first = quarters[0]!;
  let cum = refs.filter((r) => { const s = soldOn(r); return s && quarterOf(s) < first; }).length;
  return quarters.map((quarter) => {
    const byFamily = zero();
    let sold = 0;
    for (const r of refs) {
      const s = soldOn(r);
      if (s && quarterOf(s) === quarter) { sold++; for (const f of familiesOf(r)) byFamily[f]++; }
    }
    cum += sold;
    return {
      quarter, sold, byFamily, cumulativeSold: cum,
      referred: refs.filter((r) => quarterOf(r.referredOn) === quarter).length,
      lost: refs.filter((r) => { const l = r.timeline.find((t) => t.stage === "Closed lost"); return l && quarterOf(l.date) === quarter; }).length,
    };
  });
}

/** All-time sold and open pipeline per product family. */
export function familySummary(refs: Referral[]) {
  return FAMILIES.map((family) => {
    const has = refs.filter((r) => familiesOf(r).includes(family));
    return {
      family,
      sold: has.filter((r) => soldOn(r)).length,
      open: has.filter((r) => !soldOn(r) && r.stage !== "Closed lost").length,
    };
  });
}

/** Share of decided deals (sold or lost) that were sold. */
export function winRate(refs: Referral[]) {
  const sold = refs.filter((r) => soldOn(r)).length;
  const lost = refs.filter((r) => r.stage === "Closed lost").length;
  return sold + lost ? sold / (sold + lost) : null;
}
