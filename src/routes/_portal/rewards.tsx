import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Gift, Lock, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel, Pill } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { Bips, BipsJar } from "@/components/portal/Bips";
import { BipExplainer } from "@/components/portal/BipExplainer";
import { CampaignBanner } from "@/components/portal/CampaignBanner";
import { Avatar } from "@/components/portal/Avatar";
import { usePortal } from "@/components/portal/usePortal";
import { ACTIVITIES, REWARDS, type Reward } from "@/config/bips";
import { balance, nextReward } from "@/lib/bips";
import { fmtDate } from "@/lib/format";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import type { BipsLedger, ClaimableActivity } from "@/types/portal";

export const Route = createFileRoute("/_portal/rewards")({
  head: () => ({ meta: [
    { title: "Bip Rewards | Yavrio Partner Portal" },
    { name: "description", content: "Collect Bips for partnering with Yavrio and redeem them for Bip Rewards." },
    { property: "og:title", content: "Bip Rewards | Yavrio Partner Portal" },
    { property: "og:description", content: "Collect Bips and redeem them for Bip Rewards." },
  ] }),
  component: () => <NeedsPartner>{(pid) => <Rewards pid={pid} />}</NeedsPartner>,
});

function Rewards({ pid }: { pid: string }) {
  const l = useQuery(q.bips(pid));
  return (
    <>
      <PageHeader
        title="Bip Rewards"
        intro="Complete missions, collect Bips and unlock rewards. Fill the jar and choose your next treat."
        action={<BipExplainer />}
      />
      <CampaignBanner pid={pid} />
      {l.isLoading ? <ListSkeleton rows={6} /> : l.error || !l.data ? <ErrorState error={l.error} onRetry={() => l.refetch()} /> : <Body pid={pid} l={l.data} />}
    </>
  );
}

function Body({ pid, l }: { pid: string; l: BipsLedger }) {
  const { readOnly } = usePortal();
  const qc = useQueryClient();
  const { available, earned } = balance(l);
  const { next, progress, toGo } = nextReward(available);
  const pending = l.events.filter((e) => e.status === "Pending").reduce((s, e) => s + e.bips, 0);
  const streakBips = useQuery(q.streakBips());
  const campaigns = useQuery(q.campaigns(pid));
  const bipsFor = (k: keyof typeof ACTIVITIES) => {
    const m = k === "streak_3" ? 3 : k === "streak_6" ? 6 : k === "streak_12" ? 12 : null;
    return m && streakBips.data ? streakBips.data[m] : ACTIVITIES[k].bips;
  };
  const [claim, setClaim] = useState<ClaimableActivity | null>(null);
  const [confirm, setConfirm] = useState<Reward | null>(null);
  const redeem = useMutation({
    mutationFn: (id: string) => portalApi.redeemReward(id),
    onSuccess: () => { toast.success("Bip Reward requested. Your partner manager will be in touch."); setConfirm(null); void qc.invalidateQueries({ queryKey: ["bips", pid] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  const done = (a: keyof typeof ACTIVITIES) => l.events.some((e) => e.activity === a && e.status !== "Declined");
  const oneOffs = (Object.keys(ACTIVITIES) as (keyof typeof ACTIVITIES)[]).filter((k) => ACTIVITIES[k].once);
  const completedOneOffs = oneOffs.filter(done).length;
  const unlockedRewards = REWARDS.filter((r) => available >= r.bips).length;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
      <Panel className="lg:col-span-1">
        <div className="flex flex-col items-center text-center">
          <BipsJar progress={progress} />
          <p className="mt-3 text-sm text-muted-foreground">Your jar</p>
          <Bips n={available} className="text-3xl [&_svg]:h-7 [&_svg]:w-7" />
          <p className="text-xs text-muted-foreground">{earned.toLocaleString("en-GB")} earned in total{pending ? `, ${pending.toLocaleString("en-GB")} waiting for approval` : ""}</p>
        </div>
        <div className="mt-5">
          {next ? (<>
            <div className="mb-1 flex justify-between text-sm"><span>Next: <strong>{next.name}</strong></span><span>{toGo.toLocaleString("en-GB")} to go</span></div>
            <Progress value={progress * 100} aria-label={`Progress to ${next.name}`} />
          </>) : <p className="text-center text-sm font-medium">You can afford every Bip Reward. Nice work.</p>}
        </div>
      </Panel>

      <Panel
        title="Redeem your Bips"
        className="lg:col-span-2"
        action={<Pill tone={unlockedRewards ? "good" : "neutral"}><Trophy className="mr-1 h-3 w-3" aria-hidden />{unlockedRewards} unlocked</Pill>}
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {REWARDS.map((r) => {
            const ok = available >= r.bips;
            return (
              <li key={r.id} className={ok ? "flex flex-col justify-between gap-3 rounded-2xl border border-primary/30 bg-accent/40 p-4" : "flex flex-col justify-between gap-3 rounded-2xl border p-4"}>
                <div>
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{r.name}</p><Bips n={r.bips} className="text-sm" /></div>
                  <p className="text-sm text-muted-foreground">{r.detail}</p>
                  <div className="mt-2">{ok ? <Pill tone="good">Unlocked</Pill> : <Pill>Locked</Pill>}</div>
                  {!ok && <Progress className="mt-3 h-1.5" value={(available / r.bips) * 100} aria-label={`Progress to ${r.name}`} />}
                </div>
                <Button size="sm" variant={ok ? "default" : "outline"} disabled={!ok || readOnly} onClick={() => setConfirm(r)}>
                  {ok ? <><Gift className="h-4 w-4" aria-hidden />Redeem</> : <><Lock className="h-4 w-4" aria-hidden />{(r.bips - available).toLocaleString("en-GB")} to go</>}
                </Button>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel
        title="Bip missions"
        className="lg:col-span-2"
        action={<Pill tone={completedOneOffs === oneOffs.length ? "good" : "neutral"}>{completedOneOffs} of {oneOffs.length} one-offs done</Pill>}
      >
        <Progress value={(completedOneOffs / oneOffs.length) * 100} aria-label="One-off Bip missions completed" />
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {(campaigns.data ?? []).flatMap((c) => c.boost.kind === "bonus" ? [{ c, b: c.boost }] : []).map(({ c, b }) => (
            <li key={c.id} className="rounded-2xl border border-campaign/30 bg-card p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-campaign">Campaign mission · ends {fmtDate(c.end)}</p>
              <p className="mt-1 font-medium">{b.mission}</p>
              <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
              <div className="mt-4"><span className="inline-flex items-center text-primary">+<Bips n={b.bips} className="text-sm" /></span></div>
            </li>
          ))}
          {(Object.keys(ACTIVITIES) as (keyof typeof ACTIVITIES)[]).filter((k) => k !== "campaign_bonus").map((k) => {
            const a = ACTIVITIES[k]; const claimable = k === "linkedin_announcement" || k === "case_study";
            const finished = a.once && done(k);
            return (
              <li key={k} className={finished ? "rounded-2xl border border-primary/30 bg-accent/40 p-4" : "rounded-2xl border bg-card p-4"}>
                <div className="flex items-start gap-3">
                  <span className={finished ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary"}>
                    {finished ? <Check className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{a.once ? "One-off mission" : "Repeat mission"}</p>
                    <p className="mt-1 font-medium">{a.label}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{a.hint}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center text-primary">+<Bips n={bipsFor(k)} className="text-sm" /></span>
                  {finished ? <Pill tone="good"><Check className="mr-1 h-3 w-3" aria-hidden />Complete</Pill>
                    : claimable ? <Button size="sm" variant="outline" disabled={readOnly} onClick={() => setClaim(k)}>{k === "case_study" ? "Suggest a customer" : "Claim mission"}</Button>
                    : <Pill>{a.once ? "Available" : "Keep earning"}</Pill>}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="History" className="lg:col-span-1">
        {!l.events.length && !l.redemptions.length ? <EmptyState title="Your jar is waiting" body="Sign your agreement to collect your first 1,000 Bips." /> : (
          <ul className="max-h-[28rem] space-y-2 overflow-y-auto text-sm">
            {[...l.events.map((e) => ({ id: e.id, date: e.date, label: ACTIVITIES[e.activity].label, note: e.note, n: e.bips, status: e.status, who: e.memberName, boosted: !!e.boosted })),
              ...l.redemptions.map((r) => ({ id: r.id, date: r.date, label: r.rewardName, note: r.status === "Requested" ? "Bip Reward requested" : "Bip Reward sent", n: -r.bips, status: "Awarded" as const, who: undefined, boosted: false }))]
              .sort((a, b) => b.date.localeCompare(a.date)).map((h) => (
                <li key={h.id} className="flex items-start justify-between gap-2 rounded-md border p-2">
                  <Avatar name={h.who} className="mt-0.5" />
                  <div className="min-w-0 flex-1"><p className="font-medium">{h.label}{h.boosted && <span className="ml-2 rounded-full bg-campaign/10 px-2 py-0.5 text-[11px] font-semibold text-campaign">Boosted</span>}</p><p className="truncate text-xs text-muted-foreground">{h.note} · {fmtDate(h.date)}</p></div>
                  <div className="text-right">
                    <span className={h.n < 0 ? "text-muted-foreground" : "font-semibold"}>{h.n > 0 ? "+" : ""}{h.n.toLocaleString("en-GB")}</span>
                    {h.status !== "Awarded" && <div><Pill tone={h.status === "Pending" ? "amber" : "bad"}>{h.status}</Pill></div>}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </Panel>

      {claim === "case_study" ? <CaseStudyDialog pid={pid} onClose={() => setClaim(null)} />
        : claim && <ClaimDialog pid={pid} activity={claim} onClose={() => setClaim(null)} />}
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Redeem {confirm?.name}?</DialogTitle><DialogDescription>This uses {confirm?.bips.toLocaleString("en-GB")} Bips. Your partner manager will arrange it with you.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button><Button disabled={redeem.isPending} onClick={() => confirm && redeem.mutate(confirm.id)}>Redeem</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ClaimDialog({ pid, activity, onClose }: { pid: string; activity: ClaimableActivity; onClose: () => void }) {
  const qc = useQueryClient();
  const [url, setUrl] = useState(""); const [note, setNote] = useState("");
  const a = ACTIVITIES[activity];
  const valid = /^https?:\/\/\S+\.\S+/.test(url.trim());
  const send = useMutation({
    mutationFn: () => portalApi.claimBips(activity, url.trim(), note.trim()),
    onSuccess: () => { toast.success("Claim sent. We will check it and add your Bips."); void qc.invalidateQueries({ queryKey: ["bips", pid] }); onClose(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Claim: {a.label}</DialogTitle><DialogDescription>Share a link so we can check it. Worth {a.bips} Bips once approved.</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) send.mutate(); }}>
          <div><Label htmlFor="claim-url">{activity === "linkedin_announcement" ? "Link to your LinkedIn post" : "Link to the case study"}</Label>
            <Input id="claim-url" type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} required /></div>
          <div><Label htmlFor="claim-note">Anything we should know (optional)</Label><Input id="claim-note" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!valid || send.isPending}>Send claim</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CaseStudyDialog({ pid, onClose }: { pid: string; onClose: () => void }) {
  const qc = useQueryClient();
  const refs = useQuery(q.referrals(pid, {}));
  const [pick, setPick] = useState(""); const [note, setNote] = useState("");
  const list = (refs.data ?? []).filter((r) => r.stage !== "Closed lost");
  const send = useMutation({
    mutationFn: () => portalApi.requestCaseStudy(pick, note.trim()),
    onSuccess: () => { toast.success("Request sent to the Yavrio team. We will be in touch."); void qc.invalidateQueries({ queryKey: ["bips", pid] }); onClose(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Which customer should we do a case study for?</DialogTitle>
          <DialogDescription>Pick one and we will email the Yavrio team at hello@yavr.io. Worth {ACTIVITIES.case_study.bips} Bips once it goes ahead.</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (pick) send.mutate(); }}>
          {refs.isLoading ? <ListSkeleton /> : !list.length ? <EmptyState title="No customers yet" body="Refer a customer first, then suggest them here." /> : (
            <fieldset className="max-h-72 space-y-2 overflow-y-auto">
              <legend className="sr-only">Your customers</legend>
              {list.map((r) => (
                <label key={r.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm ${pick === r.id ? "border-primary bg-accent/40" : ""}`}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="case-study" value={r.id} checked={pick === r.id} onChange={() => setPick(r.id)} className="accent-primary" />
                    <span className="font-medium">{r.customer}</span>
                  </span>
                  <Pill>{r.stage}</Pill>
                </label>
              ))}
            </fieldset>
          )}
          <div><Label htmlFor="cs-note">Why this customer (optional)</Label><Input id="cs-note" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!pick || send.isPending}>Send request</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
