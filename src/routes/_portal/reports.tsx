import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { q } from "@/services/queries";
import { FAMILIES, familySummary, lastQuarters, quarterlyReport, winRate } from "@/lib/reports";
import { pct } from "@/lib/format";

export const Route = createFileRoute("/_portal/reports")({
  head: () => ({ meta: [
    { title: "Reports | Yavrio Partner Portal" },
    { name: "description", content: "Your quarterly Yavrio sales performance and deal trajectory by product family." },
    { property: "og:title", content: "Reports | Yavrio Partner Portal" },
    { property: "og:description", content: "Quarterly sales performance by product family." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <NeedsPartner>{(pid) => <Reports pid={pid} />}</NeedsPartner>,
});

const FAMILY_COLOR = { Connectivity: "var(--chart-1)", AP: "var(--chart-5)", AR: "var(--chart-4)", Treasury: "var(--chart-3)" } as const;
const FAMILY_HINT = { Connectivity: "Bank feeds, Bank reconciliation", AP: "Payments, Payment approvals, Fraud", AR: "Direct Debit, Card payments", Treasury: "Treasury management" } as const;
const axis = { fontSize: 12, fill: "var(--muted-foreground)" };

function Reports({ pid }: { pid: string }) {
  const list = useQuery(q.referrals(pid, { stage: "all", year: "all", search: "" }));
  if (list.isLoading) return <><PageHeader title="Reports" /><ListSkeleton rows={6} /></>;
  if (list.error) return <><PageHeader title="Reports" /><ErrorState error={list.error} onRetry={() => list.refetch()} /></>;
  const refs = list.data ?? [];
  if (!refs.length) return <><PageHeader title="Reports" /><EmptyState title="No deals yet" body="Your reports will fill in once you refer your first customer." /></>;

  const rows = quarterlyReport(refs, lastQuarters(new Date(), 6));
  const chart = rows.map((r) => ({ quarter: r.quarter, Referred: r.referred, Sold: r.sold, Lost: r.lost, "Total sold": r.cumulativeSold, ...r.byFamily }));
  const now = rows[rows.length - 1]!, prev = rows[rows.length - 2]!;
  const fam = familySummary(refs);
  const wr = winRate(refs);

  return (
    <>
      <PageHeader title="Reports" intro="How your Yavrio deals are moving, quarter by quarter. A deal counts as sold when the customer signs." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={`Sold in ${now.quarter}`} value={String(now.sold)} sub={`${prev.sold} in ${prev.quarter}`} />
        <Stat label={`Referred in ${now.quarter}`} value={String(now.referred)} sub={`${prev.referred} in ${prev.quarter}`} />
        <Stat label="Total sold" value={String(now.cumulativeSold)} sub="All time" />
        <Stat label="Win rate" value={wr === null ? "Not yet" : pct(wr)} sub="Sold out of sold and lost" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Deal trajectory">
          <p className="mb-3 text-sm text-muted-foreground">Total deals sold over the last six quarters.</p>
          <div className="h-64" role="img" aria-label="Line chart of total deals sold by quarter">
            <ResponsiveContainer><LineChart data={chart}>
              <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="quarter" tick={axis} /><YAxis allowDecimals={false} tick={axis} width={28} />
              <Tooltip /><Line type="monotone" dataKey="Total sold" stroke="var(--chart-1)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart></ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Quarterly performance">
          <p className="mb-3 text-sm text-muted-foreground">Deals referred, sold and lost in each quarter.</p>
          <div className="h-64" role="img" aria-label="Bar chart of deals referred, sold and lost by quarter">
            <ResponsiveContainer><BarChart data={chart}>
              <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="quarter" tick={axis} /><YAxis allowDecimals={false} tick={axis} width={28} />
              <Tooltip /><Legend />
              <Bar dataKey="Referred" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Sold" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Lost" fill="var(--destructive)" radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sold by product family" className="lg:col-span-2">
          <p className="mb-3 text-sm text-muted-foreground">A deal with products in more than one family counts in each.</p>
          <div className="h-72" role="img" aria-label="Stacked bar chart of deals sold by product family and quarter">
            <ResponsiveContainer><BarChart data={chart}>
              <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="quarter" tick={axis} /><YAxis allowDecimals={false} tick={axis} width={28} />
              <Tooltip /><Legend />
              {FAMILIES.map((f) => <Bar key={f} dataKey={f} stackId="f" fill={FAMILY_COLOR[f]} />)}
            </BarChart></ResponsiveContainer>
          </div>
          <div className="mt-6 overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Family</TableHead><TableHead>Includes</TableHead><TableHead className="text-right">Sold</TableHead><TableHead className="text-right">Open pipeline</TableHead></TableRow></TableHeader>
              <TableBody>
                {fam.map((f) => (
                  <TableRow key={f.family}>
                    <TableCell className="font-medium"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: FAMILY_COLOR[f.family] }} aria-hidden />{f.family}</TableCell>
                    <TableCell className="text-muted-foreground">{FAMILY_HINT[f.family]}</TableCell>
                    <TableCell className="text-right">{f.sold}</TableCell><TableCell className="text-right">{f.open}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
