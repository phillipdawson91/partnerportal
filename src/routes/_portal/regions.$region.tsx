import { useMemo, useState } from "react";
import { Link, Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Globe2, GraduationCap, Landmark, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ErrorState, ListSkeleton, Panel } from "@/components/portal/states";
import { DeckPanel } from "@/components/portal/DeckPanel";
import { Flag } from "@/components/portal/Flag";
import { DarkDeckBackdrop } from "@/components/portal/BrandCover";
import { usePortal } from "@/components/portal/usePortal";
import { REGION_HUBS, hubBySlug, hubForTerritory, type RegionHub } from "@/config/regions";
import { isOn } from "@/config/features";
import { ADD_ONS } from "@/config/pricing";
import { byRecency } from "@/lib/resources";
import { fromPrices, isGlobal, isRegional, tierRows } from "@/lib/regions";
import { q } from "@/services/queries";
import type { Resource } from "@/types/portal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/regions/$region")({
  head: ({ params }) => {
    const hub = hubBySlug(params.region);
    return { meta: [{ title: `${hub?.name ?? "Region"} | Yavrio Partner Portal` }, { name: "description", content: `Pricing, guides, demos and contacts for Yavrio partners ${hub?.inName ?? ""}.` }] };
  },
  component: RegionPage,
});

/** $59 for US partners, CA$79 for Canada, £79 for the UK. */
const money = (n: number, hub: RegionHub) =>
  new Intl.NumberFormat(hub.locale, { style: "currency", currency: hub.currency, maximumFractionDigits: 0 }).format(n);

function RegionPage() {
  const { region } = Route.useParams();
  const hub = hubBySlug(region);
  const r = useQuery(q.resources());
  const { partnerId } = usePortal();
  const p = useQuery({ ...q.partner(partnerId ?? ""), enabled: !!partnerId });
  const all = useMemo(() => [...(r.data ?? [])].sort(byRecency), [r.data]);
  if (!hub) return <Navigate to="/regions" replace />;

  const regional = all.filter((x) => isRegional(x, hub.region));
  const of = (types: Resource["type"][]) => regional.filter((x) => types.includes(x.type));
  const demos = all.filter((x) => (x.type === "Interactive demos" || x.type === "Tools and calculators" || x.type === "Webinars") && x.regions.includes(hub.region));
  const essentials = all.filter((x) => isGlobal(x) && x.featured);
  const home = p.data ? hubForTerritory(p.data.territory) : null;

  return (
    <>
      <Hero hub={hub} count={regional.length} isHome={home?.slug === hub.slug} loading={r.isLoading} />
      {r.error ? <ErrorState error={r.error} onRetry={() => r.refetch()} /> : r.isLoading ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-[15px]" />)}</div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-3">
            {of(["Pricing"]).length > 0 && <DeckPanel title={`Price lists for ${hub.theName}`} items={of(["Pricing"])} defaultOpen rememberAs={`hub:${hub.slug}:prices`} intro={`List prices in ${hub.currency}. Always share the latest version from here.`} />}
            {hub.market && <DeckPanel title="Pricing tiers" defaultOpen rememberAs={`hub:${hub.slug}:tiers`}><PricingTiers hub={hub} /></DeckPanel>}
            {of(["Sales and product info", "Sales plays", "Customer stories"]).length > 0 && (
              <DeckPanel title={`Selling ${hub.inName}`} items={of(["Sales and product info", "Sales plays", "Customer stories"])} defaultOpen rememberAs={`hub:${hub.slug}:selling`}
                intro="Decks, battlecards and stories made for this market." />
            )}
            {of(["How-to guides"]).length > 0 && <DeckPanel title="Setup guides for local banks and payment types" items={of(["How-to guides"])} rememberAs={`hub:${hub.slug}:guides`} />}
            {of(["Legal"]).length > 0 && <DeckPanel title="Partner agreement" items={of(["Legal"])} rememberAs={`hub:${hub.slug}:legal`} />}
            {demos.length > 0 && <DeckPanel title="Demos and tools" items={demos} rememberAs={`hub:${hub.slug}:demos`} intro="Use the link button on a card to copy a demo link for a customer." />}
            {essentials.length > 0 && <DeckPanel title="Essentials for every region" items={essentials} featured rememberAs={`hub:${hub.slug}:essentials`} />}
            {regional.length === 0 && (
              <Panel><p className="text-sm text-muted-foreground">Nothing has been made specifically for {hub.theName} yet. Everything in the <Link to="/resources" className="font-semibold text-primary hover:underline">Library</Link> applies here too.</p></Panel>
            )}
          </div>
          <aside className="space-y-3">
            <Contact loading={!!partnerId && p.isLoading} manager={p.data?.manager ?? null} hub={hub} />
            {isOn("enablement") && <ContinueLearning />}
          </aside>
        </div>
      )}
    </>
  );
}

function Hero({ hub, count, isHome, loading }: { hub: RegionHub; count: number; isHome: boolean; loading: boolean }) {
  const from = hub.market ? fromPrices(hub.market) : null;
  const fact = "min-w-0 rounded-[15px] bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10 sm:px-4 sm:py-3 [&_dd]:text-base sm:[&_dd]:text-lg";
  return (
    <section className="relative mb-5 overflow-hidden rounded-[15px] bg-[#2e2e2e] px-5 py-6 text-white md:px-8 md:py-8">
      <DarkDeckBackdrop />
      <div className="relative">
        <nav aria-label="Regions" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
          {REGION_HUBS.map((h) => (
            <Link key={h.slug} to="/regions/$region" params={{ region: h.slug }}
              className={cn("inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-[13px] font-medium ring-1 transition-colors",
                h.slug === hub.slug ? "bg-primary text-primary-foreground ring-primary" : "text-white/80 ring-white/20 hover:bg-white/10")}>
              <Flag region={h.region} className="h-4" />{h.name}
            </Link>
          ))}
        </nav>
        <p className="text-sm font-medium text-[#0ceff6]">{isHome ? "Your regional hub" : "Regional hub"}</p>
        <h1 className="mt-1 flex items-center gap-3 text-[28px] font-semibold leading-tight md:text-[40px]"><Flag region={hub.region} className="h-7 md:h-9" />Yavrio {hub.inName}</h1>
        <p className="mt-2 max-w-2xl text-white/75">Pricing in {hub.currency}, material made for {hub.theName}, demos and your Yavrio contact, in one place.</p>
        <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className={fact}><dt className="flex items-center gap-1.5 text-xs text-white/60"><Globe2 className="h-3.5 w-3.5" aria-hidden />Currency</dt><dd className="mt-1 text-lg font-semibold">{hub.currency}</dd></div>
          {from ? (
            from.samePrice ? (
              <div className={cn(fact, "col-span-2")}><dt className="flex items-center gap-1.5 text-xs text-white/60"><Landmark className="h-3.5 w-3.5" aria-hidden />Open Banking and Enhanced Treasury Connection</dt><dd className="mt-1 text-lg font-semibold">from {money(from.openBanking, hub)}<span className="text-sm font-normal text-white/60"> a month</span></dd></div>
            ) : (
              <>
                <div className={fact}><dt className="flex items-center gap-1.5 text-xs text-white/60"><Landmark className="h-3.5 w-3.5" aria-hidden />Open Banking</dt><dd className="mt-1 text-lg font-semibold">from {money(from.openBanking, hub)}<span className="text-sm font-normal text-white/60"> a month</span></dd></div>
                <div className={fact}><dt className="flex items-center gap-1.5 text-xs text-white/60"><Landmark className="h-3.5 w-3.5" aria-hidden />Enhanced Treasury Connection</dt><dd className="mt-1 text-lg font-semibold">from {money(from.enhanced, hub)}<span className="text-sm font-normal text-white/60"> a month</span></dd></div>
              </>
            )
          ) : (
            <div className={cn(fact, "col-span-2")}><dt className="text-xs text-white/60">Pricing</dt><dd className="mt-1 text-sm">See the price list below</dd></div>
          )}
          <div className={fact}><dt className="text-xs text-white/60">Made for {hub.theName}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{loading ? "..." : count}<span className="text-sm font-normal text-white/60"> resources</span></dd></div>
        </dl>
      </div>
    </section>
  );
}

/** Pricing tiers box, after the example in the brand guidelines (1.9). Figures come from src/config/pricing.ts. */
function PricingTiers({ hub }: { hub: RegionHub }) {
  const rows = tierRows(hub.market!);
  const same = fromPrices(hub.market!).samePrice;
  const addOns = ADD_ONS.filter((a) => a.price[hub.market!] != null);
  const [kind, setKind] = useState<"ob" | "etc">("ob");
  const glow = ["from-[#06af6e]/35", "from-[#06af6e]/25", "from-[#0ceff6]/25", "from-[#d4af37]/30", "from-[#0ceff6]/35"];
  return (
    <div className="px-2 md:px-4">
      <p className="text-sm text-white/65">Monthly list price per customer, by number of bank accounts. {hub.currency}.</p>
      {!same && (
        <div role="group" aria-label="Connection type" className="mt-3 inline-flex rounded-full bg-white/10 p-1 text-xs sm:hidden">
          {([["ob", "Open Banking"], ["etc", "Enhanced Treasury"]] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
              className={cn("rounded-full px-3 py-1.5 font-medium", kind === k ? "bg-primary text-primary-foreground" : "text-white/75")}>{label}</button>
          ))}
        </div>
      )}
      <div className="mt-3 overflow-hidden rounded-[15px] ring-1 ring-[#0ceff6]/30">
        <div className="grid grid-cols-[1fr_auto] gap-3 bg-white/[0.04] px-4 py-2 text-xs text-white/60 sm:grid-cols-[1fr_8rem_10rem]">
          <span>Tier</span>
          {same ? <span className="text-right sm:col-span-2">Per month</span> : <>
            <span className="hidden text-right sm:block">Open Banking</span><span className="hidden text-right sm:block">Enhanced Treasury</span>
            <span className="text-right sm:hidden">{kind === "ob" ? "Open Banking" : "Enhanced Treasury"}</span>
          </>}
        </div>
        {rows.map((t, i) => (
          <div key={t.tier} className={cn("grid grid-cols-[1fr_auto] items-center gap-3 border-t border-white/10 bg-gradient-to-r to-transparent to-60% px-4 py-2 sm:grid-cols-[1fr_8rem_10rem]", glow[i])}>
            <span className="flex items-baseline gap-2"><span className="font-semibold">Tier {t.tier}</span><span className="text-xs text-[#3df0a6]">{t.accounts} accounts</span></span>
            {same ? <span className="text-right font-semibold tabular-nums sm:col-span-2">{money(t.openBanking, hub)}</span> : <>
              <span className="hidden text-right font-semibold tabular-nums sm:block">{money(t.openBanking, hub)}</span>
              <span className="hidden text-right font-semibold tabular-nums sm:block">{money(t.enhanced, hub)}</span>
              <span className="text-right font-semibold tabular-nums sm:hidden">{money(kind === "ob" ? t.openBanking : t.enhanced, hub)}</span>
            </>}
          </div>
        ))}
      </div>
      {addOns.length > 0 && <p className="mt-3 text-sm text-white/70">Add-ons: {addOns.map((a) => `${a.label} ${money(a.price[hub.market!]!, hub)}`).join(" · ")} a month.</p>}
      <p className="mt-1 text-xs text-white/50">List prices for guidance. The price list is the reference for quotes.</p>
    </div>
  );
}

/** "Continue learning: step 3 of 6", so the next enablement step is one click from home. */
function ContinueLearning() {
  const { me } = usePortal();
  const e = useQuery({ ...q.enablement(me?.id ?? ""), enabled: !!me?.id });
  if (!e.data?.modules.length) return null;
  const modules = [...e.data.modules].sort((a, b) => a.step - b.step);
  const done = new Set(e.data.completed);
  const next = modules.find((m) => !done.has(m.id));
  const finished = modules.filter((m) => done.has(m.id)).length;
  return (
    <Link to="/enablement" className="group block rounded-[15px] border border-border/70 bg-card p-5 shadow-soft transition hover:border-primary/40">
      <p className="flex items-center gap-2 text-sm font-semibold"><GraduationCap className="h-4 w-4 text-primary" aria-hidden />{next ? "Continue learning" : "Learning path complete"}</p>
      <p className="mt-1 text-sm text-muted-foreground">{next ? <>Step {next.step} of {modules.length}: <span className="text-foreground">{next.title}</span></> : "All modules done. Nicely done."}</p>
      <Progress value={(finished / modules.length) * 100} className="mt-3 h-1.5" aria-label="Learning path progress" />
    </Link>
  );
}

function Contact({ manager, hub, loading }: { manager: { name: string; email: string; bookingUrl: string } | null; hub: RegionHub; loading: boolean }) {
  return (
    <Panel title="Your Yavrio contact">
      {loading ? <ListSkeleton rows={2} /> : manager ? (
        <>
          <p className="font-semibold">{manager.name}</p>
          <a href={`mailto:${manager.email}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><Mail className="h-3.5 w-3.5" aria-hidden />{manager.email}</a>
          <Button asChild className="mt-4 w-full"><a href={manager.bookingUrl} target="_blank" rel="noreferrer"><Phone className="h-4 w-4" aria-hidden />Book a call</a></Button>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Questions about selling Yavrio {hub.inName}? Email <a href="mailto:sales@yavr.io" className="font-semibold text-primary hover:underline">sales@yavr.io</a>.</p>
      )}
      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />Bookmark this page: it always shows the latest material for {hub.theName}.</p>
    </Panel>
  );
}
