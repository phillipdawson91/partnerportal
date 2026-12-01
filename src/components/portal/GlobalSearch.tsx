import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useResourceOpener } from "@/components/portal/ResourceCard";
import { TopicArt, topicFor } from "@/components/portal/Illustrations";
import { FORMAT_LABEL, RESOURCE_TYPES } from "@/config/resources";
import { erpShort, rankSearch, regionLabel } from "@/lib/resources";
import { q } from "@/services/queries";
import { cn } from "@/lib/utils";

/** Search every resource from any page: click the bar, press Ctrl+K / Cmd+K, or "/". Enter opens. */
export function GlobalSearch({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const r = useQuery({ ...q.resources(), enabled: open });
  const { open: openResource } = useResourceOpener();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [query, setQuery] = useState("");
  // Our own ranking (title, then category, then description) rather than loose fuzzy matching.
  const results = useMemo(() => rankSearch(r.data ?? [], query), [r.data, query]);
  const groups = useMemo(() => query.trim()
    ? [{ type: "Best matches", items: results }]
    : RESOURCE_TYPES.map((t) => ({ type: t, items: (r.data ?? []).filter((x) => x.type === t).slice(0, 4) })).filter((g) => g.items.length),
  [r.data, query, results]);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search the library"
        className={cn("flex h-9 items-center gap-2 rounded-full border bg-background px-3 text-sm text-muted-foreground transition hover:border-primary/40 hover:text-foreground", className)}>
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Search the library</span>
        <kbd className="ml-6 hidden rounded border bg-muted px-1.5 text-[11px] font-medium md:inline">{mac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }} shouldFilter={false}>
        <CommandInput placeholder="Search decks, guides, price lists, demos..." value={query} onValueChange={setQuery} />
        <CommandList className="max-h-[60vh]">
          <CommandEmpty>{r.isLoading ? "Loading..." : "Nothing matches. Try another word."}</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.type} heading={g.type}>
              {g.items.map((x) => (
                <CommandItem key={x.id} value={x.id}
                  onSelect={() => { setOpen(false); openResource(x, "view"); }} className="gap-3">
                  <TopicArt topic={topicFor(x)} className="!h-9 !w-12 shrink-0 rounded-md bg-[#effcf7]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{x.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[x.format && FORMAT_LABEL[x.format], x.erp.map(erpShort).join(" + "), regionLabel(x.regions)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
