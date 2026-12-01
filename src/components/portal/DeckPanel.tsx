import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResourceCarousel } from "@/components/portal/ResourceCard";
import { DarkDeckBackdrop } from "@/components/portal/BrandCover";
import type { Resource } from "@/types/portal";
import { cn } from "@/lib/utils";

/** A collapsible "Yavrio Dark Deck" panel holding a sideways-scrolling row of cards. */
export function DeckPanel({ title, items, defaultOpen = false, onSeeAll, intro }: { title: string; items: Resource[]; defaultOpen?: boolean; onSeeAll?: () => void; intro?: ReactNode }) {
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
      {open && intro && <p className="relative -mt-2 mb-3 max-w-2xl px-4 text-sm text-white/70 md:px-6">{intro}</p>}
      {open && (
        <div id={id} className="relative px-4 pb-6 md:px-2">
          <ResourceCarousel items={items} label={title} />
        </div>
      )}
    </section>
  );
}

