import { useMemo } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, Mail, Snowflake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, PageHeader } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { usePortal } from "@/components/portal/usePortal";
import { Rings, type Ring } from "@/components/portal/Rings";
import { StreakDots } from "@/components/portal/Streak";
import { CampaignBanner } from "@/components/portal/CampaignBanner";
import { Moments, type Achievement } from "@/components/portal/Moments";
import { Bips } from "@/components/portal/Bips";
import { q } from "@/services/queries";
import { balance, nextReward } from "@/lib/bips";
import { computeStreak, milestoneReached, nextMilestone } from "@/lib/streak";
import { REWARDS } from "@/config/bips";
import { JOURNEY_LEVELS } from "@/config/journey";
import { REFER_URL } from "@/config/links";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Momentum } from "@/types/portal";

export const Route = createFileRoute("/_portal/home")({
  head: () => ({ meta: [
    { title: "Home | Yavrio Partner Portal" },
    { name: "description", content: "Your quarter at a glance: referrals, activations and growth." },
    { property: "og:title", content: "Home | Yavrio Partner Portal" },
    { property: "og:description", content: "Your quarter at a glance." },
  ] }),
  component: () => <NeedsPartner>{(pid) => <Home pid={pid} />}</NeedsPartner>,
});

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
const compact = (n: number, currency: string) => new Intl.NumberFormat("en-GB", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(n);

function Card({ title, children, className, to }: { title: string; children: React.ReactNode; className?: string; to?: "/rewards" | "/journey" }) {
  return (
    <section aria-label={title} className={cn("flex flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-soft", className)}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
        {to && <Link to={to} className="text-muted-foreground hover:text-foreground" aria-label={`Open ${title}`}><ChevronRight className="h-4 w-4" /></Link>}
      </div>
      {children}
    </section>
  );
}

function Home({ pid }: { pid: string }) {
  const { me, impersonation } = usePortal();
  const partner = useQuery(q.partner(pid));
  const journey = useQuery(q.journey(pid));
  const momentum = useQuery(q.momentum(pid));
  const bips = useQuery(q.bips(pid));
  const streak = useMemo(() => (momentum.data ? computeStreak(momentum.data.referralMonths) : null), [momentum.data]);
  const levelIndex = journey.data ? Math.max(0, JOURNEY_LEVELS.findIndex((l) => l.stage === journey.data.current)) : 0;
  const level = JOURNEY_LEVELS[levelIndex]!;

  const achievements = useMemo<Achievement[] | null>(() => {
    if (!journey.data || !momentum.data || !bips.data || !streak) return null;
    const m = momentum.data; const out: Achievement[] = [];
    if (levelIndex > 0) out.push({ key: `level:${level.stage}`, kind: "level", headline: `Level ${levelIndex + 1} unlocked`, body: `You reached ${level.stage}.`, level: { n: levelIndex + 1, stage: level.stage } });
    const rings = [["refer", "Refer ring closed", m.refer], ["activate", "Activate ring closed", m.activate]] as const;
    for (const [k, h, v] of rings) if (v.made >= v.target) out.push({ key: `ring:${m.quarter}:${k}`, kind: "ring", headline: h, body: `You hit your ${m.quarter} target.` });
    if (m.grow.volume >= m.grow.goal) out.push({ key: `ring:${new Date().toISOString().slice(0, 7)}:grow`, kind: "ring", headline: "Grow ring closed", body: "Your customers hit this month's processing goal." });
    const ms = milestoneReached(streak.count);
    if (ms) out.push({ key: `streak:${ms}:${streakStart(streak.count)}`, kind: "streak", headline: `${ms} month streak`, body: "At least one referral every month. Keep it going." });
    const avail = balance(bips.data).available;
    for (const r of REWARDS) if (avail >= r.bips) out.push({ key: `afford:${r.id}`, kind: "afford", headline: "Bip Reward unlocked", body: `You can now redeem ${r.name}.` });
    return out;
  }, [journey.data, momentum.data, bips.data, streak, levelIndex, level]);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={`${greeting()}${impersonation ? "" : `, ${me?.name.split(" ")[0]}`}`} intro={partner.data?.name ?? " "} />

      {journey.data && (
        <Link to="/journey" className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-[13px] font-medium shadow-soft hover:border-primary">
          Level {levelIndex + 1} of {JOURNEY_LEVELS.length} · {journey.data.current}<ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </Link>
      )}
      <CampaignBanner pid={pid} />

      <section aria-label="This quarter" className="rounded-3xl border border-border/70 bg-card px-6 py-10 shadow-soft sm:px-12">
        <p className="mb-8 text-center text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{momentum.data?.quarter ?? "This quarter"}</p>
        {momentum.isLoading ? <Skeleton className="mx-auto h-40 w-full" />
          : momentum.error ? <ErrorState error={momentum.error} onRetry={() => momentum.refetch()} />
          : momentum.data && <Rings rings={toRings(momentum.data)} />}
      </section>

      {partner.data && journey.data && (
        <section aria-label="Next best action" className="mt-6 flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wider text-primary">Next best action</p>
            <p className="mt-1 text-lg font-semibold">{level.action.title.replace("{manager}", partner.data.manager.name.split(" ")[0]!)}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{partner.data.nextStep}</p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            {level.action.to === "book"
              ? <a href={partner.data.manager.bookingUrl} target="_blank" rel="noreferrer">{level.action.cta}<ArrowRight className="h-4 w-4" aria-hidden /></a>
              : level.action.to === "refer"
                ? <a href={REFER_URL} target="_blank" rel="noreferrer">{level.action.cta}<ArrowRight className="h-4 w-4" aria-hidden /></a>
                : <Link to={level.action.to}>{level.action.cta}<ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          </Button>
        </section>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card title="Monthly streak">
          {!streak ? <Skeleton className="h-20" /> : (
            <>
              <p className="text-[32px] font-semibold leading-10">{streak.count} <span className="text-[15px] font-normal text-muted-foreground">{streak.count === 1 ? "month" : "months"} in a row</span></p>
              <div className="mt-5"><StreakDots streak={streak} /></div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><Snowflake className="h-3.5 w-3.5" aria-hidden />{streak.freezesLeft} of {streak.freezesPerYear} streak freeze left this year</span>
                {nextMilestone(streak.count) && <span>{nextMilestone(streak.count)! - streak.count} to your {nextMilestone(streak.count)} month bonus</span>}
              </div>
            </>
          )}
        </Card>

        <Card title="Your Bips" to="/rewards">
          {bips.isLoading || !bips.data ? <Skeleton className="h-20" /> : (() => {
            const { available } = balance(bips.data); const { next, progress, toGo } = nextReward(available);
            return (
              <>
                <Bips n={available} className="text-[32px] leading-10 [&_svg]:h-7 [&_svg]:w-7" />
                {next ? (
                  <div className="mt-5">
                    <Progress value={progress * 100} className="h-2" aria-label={`Progress to ${next.name}`} />
                    <p className="mt-2 text-[13px] text-muted-foreground">{toGo.toLocaleString("en-GB")} to {next.name}</p>
                  </div>
                ) : <p className="mt-4 text-[13px] text-muted-foreground">You can redeem every Bip Reward.</p>}
              </>
            );
          })()}
        </Card>

        <Card title="Partner manager">
          {!partner.data ? <Skeleton className="h-20" /> : (
            <>
              <p className="text-lg font-semibold">{partner.data.manager.name}</p>
              <a className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground" href={`mailto:${partner.data.manager.email}`}>
                <Mail className="h-3.5 w-3.5" aria-hidden />{partner.data.manager.email}
              </a>
              <a href={partner.data.manager.bookingUrl} target="_blank" rel="noreferrer" className="mt-auto pt-4 text-[13px] font-semibold text-primary hover:underline">Book a call</a>
            </>
          )}
        </Card>

        <News />
      </div>

      {partner.data && me && <Moments storageKey={`yavrio-moments:${me.id}:${pid}`} achievements={achievements} partnerName={partner.data.name} />}
    </div>
  );
}

const streakStart = (count: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - count + 1); return d.toISOString().slice(0, 7); };

function toRings(m: Momentum): Ring[] {
  return [
    { key: "refer", label: "Refer", tone: "refer", value: m.refer.made, target: m.refer.target, detail: `${m.refer.made} of ${m.refer.target} referrals` },
    { key: "activate", label: "Activate", tone: "activate", value: m.activate.made, target: m.activate.target, detail: `${m.activate.made} of ${m.activate.target} gone live` },
    { key: "grow", label: "Grow", tone: "grow", value: m.grow.volume, target: m.grow.goal, detail: `${compact(m.grow.volume, m.grow.currency)} of ${compact(m.grow.goal, m.grow.currency)} this month` },
  ];
}

function News() {
  const n = useQuery(q.news());
  return (
    <Card title="Latest news">
      {n.isLoading ? <Skeleton className="h-20" /> : n.error ? <ErrorState error={n.error} />
        : !n.data?.length ? <p className="text-[13px] text-muted-foreground">Nothing new yet. Check back soon.</p>
        : (
          <ul className="space-y-4">
            {n.data.slice(0, 2).map((item) => (
              <li key={item.id}>
                <a href={item.url} target="_blank" rel="noreferrer" className="group block">
                  <p className="font-semibold group-hover:text-primary">{item.title}</p>
                  <p className="text-[13px] text-muted-foreground">{fmtDate(item.date)}</p>
                </a>
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}
