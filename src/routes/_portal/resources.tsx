import { useMemo, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, ErrorState, PageHeader } from "@/components/portal/states";
import { ResourceCarousel, ResourceGrid } from "@/components/portal/ResourceCard";
import { DarkDeckBackdrop } from "@/components/portal/BrandCover";
import { q } from "@/services/queries";
import type { Erp, Region, Resource, ResourceType } from "@/types/portal";
import { ERPS, REGIONS, RESOURCE_TYPES } from "@/config/resources";
import { NO_FILTERS, byRecency, countByType, freshness, groupByType, hasFilters, matchesFilters, type ResourceFilters } from "@/lib/resources";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/resources")({
  head: () => ({ meta: [{ title: "Resources | Yavrio Partner Portal" }, { name: "description", content: "Decks, sales plays, demos, guides, pricing and brand assets." }] }),
  component: Resources,
});

function Resources() {
  const r = useQuery(q.resources());
  const [f, setF] = useState<ResourceFilters>(NO_FILTERS);
  const set = <K extends keyof ResourceFilters>(k: K, v: ResourceFilters[K]) => setF((x) => ({ ...x, [k]: v }));

  const all = useMemo(() => [...(r.data ?? [])].sort(byRecency), [r.data]);
  // Category counts follow the other filters, so a chip never promises results that are not there.
  const counts = useMemo(() => countByType(all.filter((x) => matchesFilters(x, { ...f, type: "all" }))), [all, f]);
  const list = useMemo(() => all.filter((x) => matchesFilters(x, f)), [all, f]);
  const filtered = hasFilters(f);
  const featured = useMemo(() => all.filter((x) => x.featured).slice(0, 3), [all]);
  const fresh = useMemo(() => all.filter((x) => !x.featured && freshness(x)).slice(0, 3), [all]);

  const select = (label: string, value: string, onChange: (v: string) => void, opts: string[], allLabel: string) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="sm:w-48" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">{allLabel}</SelectItem>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <>
      <PageHeader title="Resources" intro="Everything you need to sell, demo and support Yavrio. Always the latest version." />

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:flex-wrap">
        <div className="relative flex-1 sm:min-w-56">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search resources" placeholder="Search decks, guides, pricing..." className="pl-9" value={f.search} onChange={(e) => set("search", e.target.value)} />
        </div>
        {select("Filter by Dynamics product", f.erp, (v) => set("erp", v as Erp | "all"), ERPS, "All Dynamics products")}
        {select("Filter by region", f.region, (v) => set("region", v as Region | "all"), REGIONS, "All regions")}
      </div>

      <div role="group" aria-label="Category" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip active={f.type === "all"} onClick={() => set("type", "all")}>All</Chip>
        {RESOURCE_TYPES.filter((t) => counts[t]).map((t) => (
          <Chip key={t} active={f.type === t} onClick={() => set("type", f.type === t ? "all" : (t as ResourceType))}>
            {t} <span className="tabular-nums opacity-70">{counts[t]}</span>
          </Chip>
        ))}
        {filtered && (
          <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setF(NO_FILTERS)}><X className="h-4 w-4" aria-hidden />Clear</Button>
        )}
      </div>

      {r.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>
      ) : r.error ? (
        <ErrorState error={r.error} onRetry={() => r.refetch()} />
      ) : !list.length ? (
        <EmptyState title="Nothing matches" body="Try another word or clear a filter." action={<Button variant="outline" onClick={() => setF(NO_FILTERS)}>Clear filters</Button>} />
      ) : filtered ? (
        <section aria-label="Results">
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{list.length} {list.length === 1 ? "resource" : "resources"}</p>
          <ResourceGrid items={list} />
        </section>
      ) : (
        <div className="space-y-4">
          {featured.length > 0 && <DeckPanel title="Start here" items={featured} defaultOpen />}
          {fresh.length > 0 && <DeckPanel title="New and updated" items={fresh} defaultOpen />}
          {groupByType(list).map((g, i) => (
            <DeckPanel key={g.type} title={g.type} items={g.items} defaultOpen={i === 0} onSeeAll={() => set("type", g.type)} />
          ))}
        </div>
      )}
    </>
  );
}

/** A collapsible "Yavrio Dark Deck" panel holding a sideways-scrolling row of cards. */
function DeckPanel({ title, items, defaultOpen = false, onSeeAll }: { title: string; items: Resource[]; defaultOpen?: boolean; onSeeAll?: () => void }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={`${id}-h`} className={cn("relative overflow-hidden rounded-[15px] transition-colors", open ? "bg-[#2e2e2e] text-white" : "bg-transparent")}>
      {open && <DarkDeckBackdrop />}
      <div className="relative flex items-center justify-between gap-3 px-4 py-4 md:px-6">
        <h2 id={`${id}-h`} className="text-lg font-bold tracking-tight md:text-xl">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id} className="inline-flex items-center gap-2.5 text-left">
            {title}
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", open ? "bg-white/10 text-white/80" : "bg-muted text-muted-foreground")}>{items.length}</span>
            <ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} aria-hidden />
          </button>
        </h2>
        {open && onSeeAll && items.length > 3 && (
          <Button variant="ghost" size="sm" className="shrink-0 text-white/80 hover:bg-white/10 hover:text-white" onClick={onSeeAll}>See all</Button>
        )}
      </div>
      {open && (
        <div id={id} className="relative px-4 pb-6 md:px-6">
          <ResourceCarousel items={items} label={title} />
        </div>
      )}
    </section>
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
