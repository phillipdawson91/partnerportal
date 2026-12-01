import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { REFER_URL } from "@/config/links";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { usePortal } from "@/components/portal/usePortal";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel, Pill } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { q } from "@/services/queries";
import { Bips } from "@/components/portal/Bips";
import { Avatar } from "@/components/portal/Avatar";
import { bipsByReferral } from "@/lib/bips";
import { fmtDate } from "@/lib/format";
import type { FeedbackKind, ReferralStage } from "@/types/portal";

export const Route = createFileRoute("/_portal/referrals")({
  head: () => ({ meta: [{ title: "My referrals | Yavrio Partner Portal" }, { name: "description", content: "Track every customer you have referred to Yavrio." }] }),
  component: () => <NeedsPartner>{(pid) => <Referrals pid={pid} />}</NeedsPartner>,
});

const STAGES: ReferralStage[] = ["Referred", "In discovery", "Proposal sent", "Signed", "Onboarding", "Live", "Closed lost"];
const stageTone = (s: ReferralStage) => (s === "Live" || s === "Signed" ? "good" : s === "Closed lost" ? "bad" : "neutral");

function Referrals({ pid }: { pid: string }) {
  const [stage, setStage] = useState<ReferralStage | "all">("all");
  const [year, setYear] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useQuery(q.referrals(pid, { stage, year, search }));
  const bips = useQuery(q.bips(pid));
  const byRef = bips.data ? bipsByReferral(bips.data) : new Map<string, number>();
  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);

  return (
    <>
      <PageHeader title="My referrals" intro="Every customer your firm has referred." action={<Button asChild><a href={REFER_URL} target="_blank" rel="noreferrer">Refer a customer</a></Button>} />
      <Panel>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Search referrals" placeholder="Search customer, person or reference" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={stage} onValueChange={(v) => setStage(v as ReferralStage | "all")}>
            <SelectTrigger className="sm:w-48" aria-label="Filter by stage"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All stages</SelectItem>{STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={(v) => setYear(v === "all" ? "all" : Number(v))}>
            <SelectTrigger className="sm:w-36" aria-label="Filter by year"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All years</SelectItem>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {list.isLoading ? <ListSkeleton rows={6} /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
          : !list.data?.length ? <EmptyState title="Nothing here yet" body="Every great pipeline starts with one customer. Try a different filter, or refer someone today." action={<Button asChild><a href={REFER_URL} target="_blank" rel="noreferrer">Refer a customer</a></Button>} />
          : (
            <>
            <ul className="grid gap-2 md:hidden">
              {list.data.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setOpenId(r.id)} aria-label={`Open ${r.customer}`}
                    className="flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left active:bg-muted">
                    <Avatar name={r.referredBy} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{r.customer}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.referredBy} · {fmtDate(r.referredOn)}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Pill tone={stageTone(r.stage)}>{r.stage}</Pill>
                      <Bips n={byRef.get(r.id) ?? 0} className="text-xs" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Customer</TableHead><TableHead>Referred on</TableHead><TableHead>Referred by</TableHead>
                  <TableHead>Stage</TableHead><TableHead>Last update</TableHead><TableHead>Expected go-live</TableHead><TableHead>Bips</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {list.data.map((r) => (
                    <TableRow key={r.id} tabIndex={0} className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                      onClick={() => setOpenId(r.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpenId(r.id))}
                      aria-label={`Open ${r.customer}`}>
                      <TableCell className="font-medium">{r.customer}</TableCell>
                      <TableCell>{fmtDate(r.referredOn)}</TableCell>
                      <TableCell><span className="inline-flex items-center gap-2"><Avatar name={r.referredBy} />{r.referredBy}</span></TableCell>
                      <TableCell><Pill tone={stageTone(r.stage)}>{r.stage}</Pill></TableCell>
                      <TableCell>{fmtDate(r.lastUpdate)}</TableCell>
                      <TableCell>{r.expectedGoLive ? fmtDate(r.expectedGoLive) : "Not set"}</TableCell>
                      <TableCell><Bips n={byRef.get(r.id) ?? 0} className="text-sm" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            </>
          )}
      </Panel>
      <Sheet open={!!openId} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">{openId && <Detail pid={pid} id={openId} />}</SheetContent>
      </Sheet>
    </>
  );
}

function Detail({ pid, id }: { pid: string; id: string }) {
  const r = useQuery(q.referral(pid, id));
  const b = useQuery(q.bips(pid));
  if (r.isLoading) return <><SheetHeader><SheetTitle>Loading</SheetTitle><SheetDescription className="sr-only">Loading referral</SheetDescription></SheetHeader><ListSkeleton rows={5} className="mt-6" /></>;
  if (r.error || !r.data) return <><SheetHeader><SheetTitle>Referral</SheetTitle><SheetDescription className="sr-only">Error</SheetDescription></SheetHeader><ErrorState error={r.error} /></>;
  const d = r.data;
  return (
    <>
      <SheetHeader>
        <SheetTitle>{d.customer}</SheetTitle>
        <SheetDescription>{d.reference} · {d.erp}</SheetDescription>
      </SheetHeader>
      <div className="mt-6 space-y-6">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-accent px-3 py-2 text-sm">
          <span className="text-muted-foreground">Bips from this customer</span>
          <Bips n={b.data ? (bipsByReferral(b.data).get(id) ?? 0) : 0} />
        </div>
        <section>
          <h3 className="mb-3 font-semibold">Stage timeline</h3>
          <ol className="space-y-3 border-l-2 border-border pl-4">
            {d.timeline.map((t) => (
              <li key={t.stage} className="relative">
                <span className={`absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full ${t.stage === "Closed lost" ? "bg-destructive" : "bg-primary"}`} aria-hidden />
                <p className="text-sm font-medium">{t.stage}</p><p className="text-xs text-muted-foreground">{fmtDate(t.date)}</p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3 className="mb-2 font-semibold">Products in scope</h3>
          <div className="flex flex-wrap gap-2">{d.products.map((p) => <Pill key={p}>{p}</Pill>)}</div>
        </section>
        <section>
          <h3 className="mb-2 font-semibold">Banks in scope</h3>
          <ul className="divide-y rounded-2xl border">
            {d.banks.map((b) => (
              <li key={b.name} className="flex items-center justify-between gap-2 p-3 text-sm">
                <span><span className="font-medium">{b.name}</span> <span className="text-muted-foreground">· {b.country} · {b.accounts} accounts</span></span>
                <Pill tone={b.connectionType === "Open Banking" ? "good" : "amber"}>{b.connectionType}</Pill>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">Enhanced Treasury Connections can take up to three months, set by the bank.</p>
        </section>
        <Feedback pid={pid} id={id} />
      </div>
    </>
  );
}

const KINDS: FeedbackKind[] = ["Deal not going ahead", "Timing has changed", "New contact", "Other"];

function Feedback({ pid, id }: { pid: string; id: string }) {
  const { readOnly } = usePortal();
  const qc = useQueryClient();
  const list = useQuery(q.referralFeedback(pid, id));
  const [kind, setKind] = useState<FeedbackKind>("Deal not going ahead");
  const [text, setText] = useState("");
  const send = useMutation({
    mutationFn: () => portalApi.sendReferralFeedback(id, kind, text.trim()),
    onSuccess: () => { toast.success("Thanks. Your partner manager has your update."); setText(""); void qc.invalidateQueries({ queryKey: ["feedback", pid, id] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <section>
      <h3 className="mb-1 font-semibold">Give us an update</h3>
      <p className="mb-3 text-sm text-muted-foreground">Tell us if anything has changed with this customer.</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(); }}>
        <Select value={kind} onValueChange={(v) => setKind(v as FeedbackKind)}>
          <SelectTrigger aria-label="Type of update"><SelectValue /></SelectTrigger>
          <SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent>
        </Select>
        <Label htmlFor="fb-text" className="sr-only">Details</Label>
        <Textarea id="fb-text" rows={3} placeholder="What has happened?" value={text} onChange={(e) => setText(e.target.value)} disabled={readOnly} />
        <Button type="submit" size="sm" disabled={!text.trim() || send.isPending || readOnly}>Send update</Button>
      </form>
      {list.isLoading ? <ListSkeleton rows={1} className="mt-4" /> : !!list.data?.length && (
        <ul className="mt-4 space-y-2">
          {list.data.map((f) => (
            <li key={f.id} className="rounded-2xl border p-3 text-sm">
              <div className="flex justify-between gap-2"><Pill tone={f.kind === "Deal not going ahead" ? "bad" : "neutral"}>{f.kind}</Pill><span className="text-xs text-muted-foreground">{f.author} · {fmtDate(f.date)}</span></div>
              <p className="mt-2">{f.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
