import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, ErrorState, PageHeader, Pill } from "@/components/portal/states";
import { q } from "@/services/queries";
import type { Erp, Region } from "@/types/portal";
import { ERPS, REGIONS, RESOURCE_TYPES } from "@/config/resources";

export const Route = createFileRoute("/_portal/resources")({
  head: () => ({ meta: [{ title: "Resources | Yavrio Partner Portal" }, { name: "description", content: "Decks, demos, guides, pricing and brand assets." }] }),
  component: Resources,
});

function Resources() {
  const r = useQuery(q.resources());
  const [erp, setErp] = useState<string>("all");
  const [region, setRegion] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [s, setS] = useState("");
  const list = useMemo(() => (r.data ?? []).filter((x) =>
    (erp === "all" || x.erp.includes(erp as Erp)) && (region === "all" || x.regions.includes(region as Region)) &&
    (type === "all" || x.type === type) && (!s || `${x.title} ${x.type}`.toLowerCase().includes(s.toLowerCase()))), [r.data, erp, region, type, s]);

  const filter = (label: string, value: string, set: (v: string) => void, opts: string[], all: string) => (
    <Select value={value} onValueChange={set}>
      <SelectTrigger className="sm:w-48" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">{all}</SelectItem>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <>
      <PageHeader title="Resources" intro="Everything you need to sell and support Yavrio." />
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:flex-wrap">
        <div className="relative flex-1 sm:min-w-56">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search resources" placeholder="Search resources" className="pl-9" value={s} onChange={(e) => setS(e.target.value)} />
        </div>
        {filter("Filter by ERP", erp, setErp, ERPS, "All ERPs")}
        {filter("Filter by region", region, setRegion, REGIONS, "All regions")}
        {filter("Filter by type", type, setType, RESOURCE_TYPES, "All types")}
      </div>
      {r.isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}</div>
        : r.error ? <ErrorState error={r.error} onRetry={() => r.refetch()} />
        : !list.length ? <EmptyState title="Nothing matches" body="Try clearing a filter." />
        : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((x) => (
              <li key={x.id} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
                <img src={x.thumbnailUrl} alt="" loading="lazy" className="aspect-video w-full bg-muted object-cover" />
                <div className="flex flex-1 flex-col p-4">
                  <Pill>{x.type}</Pill>
                  <p className="mt-2 font-semibold">{x.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{x.erp.join(", ")} · {x.regions.join(", ")}</p>
                  <div className="mt-auto flex gap-2 pt-4">
                    <Button size="sm" asChild><a href={x.viewUrl} target="_blank" rel="noreferrer" aria-label={`View ${x.title}`}><ExternalLink className="h-4 w-4" aria-hidden />View</a></Button>
                    {x.downloadUrl && <Button size="sm" variant="outline" asChild><a href={x.downloadUrl} download aria-label={`Download ${x.title}`}><Download className="h-4 w-4" aria-hidden />Download</a></Button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
