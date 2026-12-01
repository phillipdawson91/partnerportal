import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircleQuestion, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState, ErrorState, PageHeader } from "@/components/portal/states";
import { ResourceGrid } from "@/components/portal/ResourceCard";
import { DeckPanel } from "@/components/portal/DeckPanel";
import { Flag } from "@/components/portal/Flag";
import { usePortal } from "@/components/portal/usePortal";
import { q } from "@/services/queries";
import type { Erp, Region, ResourceType } from "@/types/portal";
import { ERPS, REGIONS, RESOURCE_TYPES } from "@/config/resources";
import { NO_FILTERS, byRecency, countByType, groupByType, matchesFilters, type ResourceFilters } from "@/lib/resources";
import { readPref, writePref } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/resources")({
  head: () => ({ meta: [{ title: "Library | Yavrio Partner Portal" }, { name: "description", content: "Decks, sales plays, demos, guides, pricing and brand assets." }] }),
  component: Library,
});

const REGION_NAME: Record<Region, string> = { UK: "United Kingdom", EU: "Europe", US: "United States", Canada: "Canada", Singapore: "Singapore" };

function Library() {
  const r = useQuery(q.resources());
  const { me, partnerId } = usePortal();
  const partner = useQuery({ ...q.partner(partnerId ?? ""), enabled: !!partnerId });
  const prefKey = `library:${me?.id ?? "anon"}`;

  // Filters are remembered per person. Region starts as the partner's own territory.
  const [f, setF] = useState<ResourceFilters>(() => ({ ...NO_FILTERS, ...readPref<Partial<ResourceFilters>>(prefKey, {}), search: "" }));
  const [regionChosen, setRegionChosen] = useState(() => readPref<Partial<ResourceFilters>>(prefKey, {}).region !== undefined);
  useEffect(() => {
    if (!regionChosen && partner.data?.territory) setF((x) => ({ ...x, region: partner.data!.territory }));
  }, [partner.data, regionChosen]);
  const set = <K extends keyof ResourceFilters>(k: K, v: ResourceFilters[K]) => {
    setF((x) => {
      const next = { ...x, [k]: v };
      writePref(prefKey, { erp: next.erp, region: next.region, type: next.type });
      return next;
    });
    if (k === "region") setRegionChosen(true);
  };
  const [sheet, setSheet] = useState(false);

  const all = useMemo(() => [...(r.data ?? [])].sort(byRecency), [r.data]);
  const inRegion = useMemo(() => all.filter((x) => matchesFilters(x, { ...NO_FILTERS, region: f.region, erp: f.erp })), [all, f.region, f.erp]);
  const counts = useMemo(() => countByType(inRegion.filter((x) => matchesFilters(x, { ...NO_FILTERS, search: f.search }))), [inRegion, f.search]);
  const list = useMemo(() => all.filter((x) => matchesFilters(x, f)), [all, f]);
  // Region and Dynamics product shape the panels; search or a category switches to a flat list of results.
  const narrowed = !!f.search.trim() || f.type !== "all";
  const featured = useMemo(() => inRegion.filter((x) => x.featured).slice(0, 4), [inRegion]);
  const extraFilters = (f.erp !== "all" ? 1 : 0) + (f.type !== "all" ? 1 : 0);

  const regionSelect = (
    <Select value={f.region} onValueChange={(v) => set("region", v as Region | "all")}>
      <SelectTrigger className="h-10 w-full justify-start gap-1.5 sm:w-auto [&>svg]:ml-auto" aria-label="Region">
        <span className="text-muted-foreground">Showing:</span><SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All regions</SelectItem>
        {REGIONS.map((o) => <SelectItem key={o} value={o}><span className="flex items-center gap-2"><Flag region={o} className="h-3.5" />{REGION_NAME[o]}</span></SelectItem>)}
      </SelectContent>
    </Select>
  );
  const erpSelect = (
    <Select value={f.erp} onValueChange={(v) => set("erp", v as Erp | "all")}>
      <SelectTrigger className="h-10 w-full sm:w-44" aria-label="Dynamics product"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">BC and F&O</SelectItem>{ERPS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
    </Select>
  );
  const chips = (wrap: boolean) => (
    <div role="group" aria-label="Category" className={cn("flex gap-2", wrap ? "flex-wrap" : "-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 md:[mask-image:linear-gradient(90deg,black_92%,transparent)] [&::-webkit-scrollbar]:hidden")}>
      <Chip active={f.type === "all"} onClick={() => set("type", "all")}>All</Chip>
      {RESOURCE_TYPES.filter((t) => counts[t]).map((t) => (
        <Chip key={t} active={f.type === t} onClick={() => set("type", f.type === t ? "all" : (t as ResourceType))}>
          {t} <span className="tabular-nums opacity-70">{counts[t]}</span>
        </Chip>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader title="Library" intro="Everything you need to sell, demo and support Yavrio. Always the latest version." />

      <div className="mb-3 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search the library" placeholder="Search decks, guides, pricing..." className="h-10 pl-9" value={f.search} onChange={(e) => set("search", e.target.value)} />
        </div>
        <div className="hidden gap-2 md:flex">{erpSelect}{regionSelect}</div>
        <Button variant="outline" className="h-10 shrink-0 md:hidden" onClick={() => setSheet(true)} aria-label="Filters">
          <SlidersHorizontal className="h-4 w-4" aria-hidden />Filter{extraFilters > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{extraFilters}</span>}
        </Button>
      </div>
      <div className="mb-6 hidden md:block">{chips(false)}</div>
      {/* On phones, show the region in a single line; everything else lives behind Filter. */}
      <p className="mb-4 text-sm text-muted-foreground md:hidden">
        Showing <button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={() => setSheet(true)}>{f.region === "all" ? "all regions" : REGION_NAME[f.region]}</button>
        {f.type !== "all" && <> · {f.type}</>}
      </p>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-[15px]">
          <SheetHeader><SheetTitle>Filter the library</SheetTitle><SheetDescription>Your choices are remembered on this device.</SheetDescription></SheetHeader>
          <div className="mt-4 space-y-3 px-4 pb-6">
            {regionSelect}{erpSelect}
            <div className="pt-2">{chips(true)}</div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => { set("erp", "all"); set("type", "all"); }}>Reset</Button>
              <Button className="flex-1" onClick={() => setSheet(false)}>Show results</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {r.isLoading ? (
        <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-72 rounded-[15px]" />)}</div>
      ) : r.error ? (
        <ErrorState error={r.error} onRetry={() => r.refetch()} />
      ) : narrowed ? (
        !list.length ? (
          <EmptyState title="Nothing matches" body="Try another word, or show all regions." action={<Button variant="outline" onClick={() => { set("search", ""); set("type", "all"); }}>Clear search</Button>} />
        ) : (
          <section aria-label="Results">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">{list.length} {list.length === 1 ? "resource" : "resources"}</p>
              <Button variant="ghost" size="sm" onClick={() => { set("search", ""); set("type", "all"); }}><X className="h-4 w-4" aria-hidden />Clear</Button>
            </div>
            <ResourceGrid items={list} />
          </section>
        )
      ) : (
        <div className="space-y-3">
          {featured.length > 0 && <DeckPanel title="Start here" items={featured} defaultOpen featured rememberAs="lib:start" />}
          {/* Featured items live in "Start here" only, so nothing appears twice on the page. "See all" still lists everything. */}
          {groupByType(inRegion.filter((x) => !featured.includes(x))).map((g, i) => (
            <DeckPanel key={g.type} title={g.type} items={g.items} defaultOpen={i === 0} rememberAs={`lib:${g.type}`} onSeeAll={() => set("type", g.type)} />
          ))}
        </div>
      )}

      <AskManager manager={partner.data?.manager ?? null} />
    </>
  );
}

function AskManager({ manager }: { manager: { name: string; email: string } | null }) {
  return (
    <p className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-muted-foreground">
      <MessageCircleQuestion className="h-4 w-4 text-primary" aria-hidden />
      Can't find something?
      {manager ? <a className="font-semibold text-primary hover:underline" href={`mailto:${manager.email}?subject=${encodeURIComponent("Looking for partner material")}`}>Ask {manager.name.split(" ")[0]}</a>
        : <Link to="/help" className="font-semibold text-primary hover:underline">Ask your partner manager</Link>}
    </p>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted")}>
      {children}
    </button>
  );
}
