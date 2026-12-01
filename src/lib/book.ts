import { estimate } from "./estimator";
import type { Book, Referral } from "@/types/portal";

const liveDate = (r: Referral) => r.timeline.find((t) => t.stage === "Live")?.date ?? null;

/** Estimated annual recurring commission across live customers, using the estimator at list price with no add-ons. */
export function customerAnnual(r: Referral, rate: number) {
  const accounts = r.banks.reduce((s, b) => s + b.accounts, 0);
  return estimate({ market: "UK", connection: "Open Banking", accounts, addOns: [], yearlyCardVolume: 0, rate }).partnerYearly;
}

export function buildBook(referrals: Referral[], rate: number, now = new Date()): Book {
  const live = referrals.filter((r) => r.stage === "Live" && liveDate(r));
  const history = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { month, annual: live.filter((r) => liveDate(r)! <= end).reduce((s, r) => s + customerAnnual(r, rate), 0) };
  });
  const annual = live.reduce((s, r) => s + customerAnnual(r, rate), 0);
  const fallback = estimate({ market: "UK", connection: "Open Banking", accounts: 1, addOns: [], yearlyCardVolume: 0, rate }).partnerYearly;
  return { currency: "GBP", annual, history, perCustomerAnnual: live.length ? annual / live.length : fallback, liveCustomers: live.length };
}
