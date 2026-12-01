import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResourceCarousel } from "@/components/portal/ResourceCard";
import { DarkDeckBackdrop } from "@/components/portal/BrandCover";
import { readPref, writePref } from "@/lib/storage";
import type { Resource } from "@/types/portal";
import { cn } from "@/lib/utils";

/**
 * A collapsible "Yavrio Dark Deck" panel holding a sideways-scrolling row of cards.
 * Open or closed, it stays a dark panel, so the page doesn't stripe as panels are toggled.
 * The open/closed state is remembered per viewer when `rememberAs` is given.
 */
export function DeckPanel({ title, items, defaultOpen = false, onSeeAll, intro, rememberAs, featured = false, children }: {
  title: string; items?: Resource[]; defaultOpen?: boolean; onSeeAll?: () => void; intro?: ReactNode;
  rememberAs?: string; featured?: boolean; children?: ReactNode;
}) {
  const key = rememberAs ? `panel:${rememberAs}` : null;
  const [open, setOpenState] = useState(() => (key ? readPref(key, defaultOpen) : defaultOpen));
  const setOpen = (v: boolean) => { setOpenState(v); if (key) writePref(key, v); };
  const id = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const count = items?.length;
  return (
    <section aria-labelledby={`${id}-h`} className="relative overflow-hidden rounded-[15px] bg-[#2e2e2e] text-white">
      {open && <DarkDeckBackdrop />}
      <div className={cn("relative flex items-center justify-between gap-3 px-4 md:px-6", open ? "py-4" : "py-3")}>
        <h2 id={`${id}-h`} className={cn("font-bold", open ? "text-lg md:text-xl" : "text-base")}>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="inline-flex items-center gap-2.5 text-left">
            {title}
            {count !== undefined && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-white/80">{count}</span>}
            <ChevronDown className={cn("h-5 w-5 text-[#0ceff6] transition-transform", open && "rotate-180")} aria-hidden />
          </button>
        </h2>
        {open && onSeeAll && (count ?? 0) > 3 && (
          <Button variant="ghost" size="sm" className="shrink-0 text-white/80 hover:bg-white/10 hover:text-white" onClick={onSeeAll}>See all</Button>
        )}
      </div>
      {open && intro && <p className="relative -mt-2 mb-3 max-w-2xl px-4 text-sm text-white/70 md:px-6">{intro}</p>}
      {open && (
        <div id={id} className="relative px-4 pb-6 md:px-2">
          {children ?? (items && <ResourceCarousel items={items} label={title} showLogo={featured} />)}
        </div>
      )}
    </section>
  );
}
