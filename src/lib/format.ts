export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not yet";
export const fmtMonth = (m: string) => new Date(`${m}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
export const fmtMoney = (n: number, currency: string, digits = 0) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
export const pct = (r: number) => `${Math.round(r * 100)}%`;
