import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EST, EmptyState, ErrorState, ListSkeleton, PageHeader, Panel } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { q } from "@/services/queries";
import { ADD_ONS, CURRENCY, MARKET_LABEL, type Market } from "@/config/pricing";
import { estimate } from "@/lib/estimator";
import { fmtMoney, fmtMonth, pct } from "@/lib/format";
import type { ConnectionType } from "@/types/portal";

export const Route = createFileRoute("/_portal/earnings")({
  head: () => ({ meta: [{ title: "Earnings | Yavrio Partner Portal" }, { name: "description", content: "Your commission, an earnings estimator and statements." }] }),
  component: () => <NeedsPartner>{(pid) => <Earnings pid={pid} />}</NeedsPartner>,
});

function Earnings({ pid }: { pid: string }) {
  const e = useQuery(q.earnings(pid));
  return (
    <>
      <PageHeader title="Earnings" intro="What you earn from the customers you refer." />
      <div className="grid gap-5">
        <BookHero pid={pid} />
        <div className="grid gap-5 md:grid-cols-3">
          <Panel title="Your commission">
            {e.isLoading ? <ListSkeleton rows={2} /> : e.error ? <ErrorState error={e.error} /> : e.data && (
              <>
                <p className="text-4xl font-bold text-primary">{pct(e.data.commissionRate)}</p>
                <p className="mt-2 text-sm text-muted-foreground">Referral commitment: {e.data.referralCommitment}</p>
              </>
            )}
          </Panel>
          <Panel title="How it works" className="md:col-span-2">
            <ul className="list-disc space-y-2 pl-5 text-sm">
              <li>Commission is paid on what Yavrio collects from the customer, for as long as the customer stays.</li>
              <li>Billing starts from the customer's first live bank connection.</li>
              <li>New Dynamics builds take longer to start paying than customers who are already live.</li>
            </ul>
          </Panel>
        </div>
        {e.data && <Estimator rate={e.data.commissionRate} />}
        <Statements pid={pid} />
      </div>
    </>
  );
}

function Estimator({ rate }: { rate: number }) {
  const [market, setMarket] = useState<Market>("UK");
  const [connection, setConnection] = useState<ConnectionType>("Open Banking");
  const [accounts, setAccounts] = useState(4);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [cards, setCards] = useState(0);
  const r = estimate({ market, connection, accounts, addOns, yearlyCardVolume: cards, rate });
  const cur = CURRENCY[market];
  const m = (n: number) => fmtMoney(n, cur, n % 1 ? 2 : 0);
  const avail = ADD_ONS.filter((a) => a.price[market] != null);

  return (
    <Panel title="Earnings estimator" action={<span className="text-xs text-muted-foreground">{EST}</span>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="market">Market</Label>
            <Select value={market} onValueChange={(v) => { setMarket(v as Market); setAddOns([]); }}>
              <SelectTrigger id="market"><SelectValue /></SelectTrigger>
              <SelectContent>{(Object.keys(MARKET_LABEL) as Market[]).map((k) => <SelectItem key={k} value={k}>{MARKET_LABEL[k]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {market !== "UK" && (
            <div className="space-y-1.5">
              <Label htmlFor="conn">Connection type</Label>
              <Select value={connection} onValueChange={(v) => setConnection(v as ConnectionType)}>
                <SelectTrigger id="conn"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="Open Banking">Open Banking</SelectItem><SelectItem value="Enhanced Treasury Connection">Enhanced Treasury Connection</SelectItem></SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="accts">Number of bank accounts</Label>
            <Input id="accts" type="number" min={1} value={accounts} onChange={(e) => setAccounts(Math.max(1, Number(e.target.value) || 1))} />
            <p className="text-xs text-muted-foreground">This puts the customer on Tier {r.tier} at {m(r.tierPrice)} a month.</p>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Add-ons</legend>
            {avail.map((a) => (
              <div key={a.id} className="flex items-center gap-2">
                <Checkbox id={`ao-${a.id}`} checked={addOns.includes(a.id)} onCheckedChange={(c) => setAddOns(c ? [...addOns, a.id] : addOns.filter((x) => x !== a.id))} />
                <Label htmlFor={`ao-${a.id}`} className="font-normal">{a.label} ({m(a.price[market]!)} a month)</Label>
              </div>
            ))}
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="cards">Yearly card volume ({cur})</Label>
            <Input id="cards" type="number" min={0} step={1000} value={cards} onChange={(e) => setCards(Math.max(0, Number(e.target.value) || 0))} />
            <p className="text-xs text-muted-foreground">Card payments carry one processing fee.</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-5">
            <p className="text-sm font-semibold">The customer pays</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Figure label="Per month" value={m(r.customerMonthly)} />
              <Figure label="Per year" value={m(r.customerYearly)} />
            </div>
            {cards > 0 && <p className="mt-2 text-xs text-muted-foreground">Plus one card processing fee.</p>}
          </div>
          <div className="rounded-2xl bg-gradient-green p-5 text-primary-foreground">
            <p className="text-sm font-semibold">You earn at {pct(rate)}</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Figure label="Per month" value={m(r.partnerMonthly)} light />
              <Figure label="Per year" value={m(r.partnerYearly)} light />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-primary-foreground/30 pt-4">
              <Figure label="After 1 year" value={m(r.cumulative.y1)} light />
              <Figure label="After 3 years" value={m(r.cumulative.y3)} light />
              <Figure label="After 5 years" value={m(r.cumulative.y5)} light />
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Figure({ label, value, light }: { label: string; value: string; light?: boolean }) {
  return (
    <div>
      <p className={`text-xs ${light ? "opacity-90" : "text-muted-foreground"}`}>{label}</p>
      <p className="text-xl font-bold">{value}</p>
      <p className={`text-[10px] ${light ? "opacity-80" : "text-muted-foreground"}`}>{EST}</p>
    </div>
  );
}

function Statements({ pid }: { pid: string }) {
  const s = useQuery(q.statements(pid));
  return (
    <Panel title="Statements">
      {s.isLoading ? <ListSkeleton rows={4} /> : s.error ? <ErrorState error={s.error} onRetry={() => s.refetch()} />
        : !s.data?.length ? <EmptyState title="No statements yet" body="Statements appear once your first customer starts paying." />
        : (
          <ul className="divide-y">
            {s.data.map((st) => (
              <li key={st.id} className="flex items-center justify-between gap-3 py-3">
                <span className="font-medium">{fmtMonth(st.month)}</span>
                <span className="ml-auto">{fmtMoney(st.amount, st.currency, 2)}</span>
                <Button variant="outline" size="sm" asChild>
                  <a href={st.url} target="_blank" rel="noreferrer" aria-label={`Download ${fmtMonth(st.month)} statement`}><Download className="h-4 w-4" aria-hidden />Download</a>
                </Button>
              </li>
            ))}
          </ul>
        )}
    </Panel>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 160, h = 40, max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="text-primary" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** "Your book": estimated yearly commission from live customers, and what more activations would add. */
function BookHero({ pid }: { pid: string }) {
  const b = useQuery(q.book(pid));
  const m = useQuery(q.momentum(pid));
  if (b.isLoading) return <ListSkeleton rows={2} />;
  if (b.error || !b.data) return <ErrorState error={b.error} onRetry={() => b.refetch()} />;
  const more = m.data ? Math.max(1, m.data.activate.target - m.data.activate.made) : 2;
  return (
    <section aria-label="Your book" className="rounded-3xl border border-border/70 bg-card p-8 shadow-soft">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Your book</p>
          <p className="mt-2 text-[32px] font-semibold leading-10 tabular-nums md:text-5xl md:leading-[56px]">{fmtMoney(b.data.annual, b.data.currency)} <span className="text-lg font-normal text-muted-foreground">a year</span></p>
          <p className="mt-1 text-[13px] text-muted-foreground">From {b.data.liveCustomers} live {b.data.liveCustomers === 1 ? "customer" : "customers"}. {EST}</p>
        </div>
        <div className="flex flex-col items-end gap-1"><Sparkline values={b.data.history.map((h) => h.annual)} /><span className="text-[13px] text-muted-foreground">Last 12 months</span></div>
      </div>
      <p className="mt-6 border-t pt-4 text-[15px]">
        Add {more} more live {more === 1 ? "customer" : "customers"} this quarter ≈ <strong className="text-primary">+{fmtMoney(more * b.data.perCustomerAnnual, b.data.currency)} a year</strong>
      </p>
    </section>
  );
}
