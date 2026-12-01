import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft, ChevronRight, Download, ExternalLink, Eye, File, FileSpreadsheet, FileText, Film, FolderArchive,
  Image as ImageIcon, Link2, Loader2, MousePointerClick, Presentation, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BrandCover } from "@/components/portal/BrandCover";
import { FORMAT_LABEL } from "@/config/resources";
import { erpShort, freshness, regionLabel } from "@/lib/resources";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import type { Resource, ResourceFormat, ResourceLinkKind } from "@/types/portal";
import { cn } from "@/lib/utils";

// ---- opening files ----
// Files live in SharePoint. The API mints a short-lived link per user, so a plain <a href>
// cannot work: we ask for the link, then show it in the preview frame or open a new tab.

interface Opener { open: (r: Resource, kind: ResourceLinkKind) => void; busy: string | null }
const OpenerCtx = createContext<Opener | null>(null);

export function ResourceOpenerProvider({ children }: { children: ReactNode }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ r: Resource; url: string } | null>(null);

  const open = useCallback(async (r: Resource, kind: ResourceLinkKind) => {
    // Links to outside pages (demos, webinars on other sites) need no API call.
    if (!r.managed && r.viewUrl && kind === "view") { window.open(r.viewUrl, "_blank", "noopener"); return; }
    // Open the tab now, inside the click, so pop-up blockers allow it; point it at the file once we have the link.
    const tab = kind === "download" ? null : window.open("about:blank", "_blank");
    setBusy(`${r.id}:${kind}`);
    try {
      const link = await portalApi.getResourceLink(r.id, kind);
      if (kind === "view" && link.embed) { tab?.close(); setPreview({ r, url: link.url }); return; }
      if (tab) { tab.opener = null; tab.location.href = link.url; return; }
      const a = document.createElement("a");
      a.href = link.url; a.rel = "noopener"; a.download = "";
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {
      tab?.close();
      toast.error(friendlyMessage(e));
    } finally {
      setBusy(null);
    }
  }, []);

  return (
    <OpenerCtx.Provider value={{ open: (r, k) => void open(r, k), busy }}>
      {children}
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="flex h-[90vh] max-w-5xl flex-col gap-3 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{preview?.r.title}</DialogTitle>
            <DialogDescription>{preview?.r.description ?? preview?.r.type}</DialogDescription>
          </DialogHeader>
          {preview && (
            <iframe title={`Preview of ${preview.r.title}`} src={preview.url} className="min-h-0 w-full flex-1 rounded-xl border bg-muted"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-downloads" />
          )}
          {preview && preview.r.downloadUrl !== null && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => void open(preview.r, "download")}><Download className="h-4 w-4" aria-hidden />Download</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </OpenerCtx.Provider>
  );
}

export function useResourceOpener(): Opener {
  const c = useContext(OpenerCtx);
  if (!c) throw new Error("useResourceOpener outside ResourceOpenerProvider");
  return c;
}

// ---- card ----

const FORMAT_ICON: Record<ResourceFormat, LucideIcon> = {
  pdf: FileText, deck: Presentation, doc: FileText, sheet: FileSpreadsheet, video: Film, image: ImageIcon,
  demo: MousePointerClick, link: Link2, zip: FolderArchive, other: File,
};

/** The document's own cover (SharePoint preview), or a Light Deck cover when there is none. */
function Cover({ r }: { r: Resource }) {
  const [failed, setFailed] = useState(false);
  if (!r.thumbnailUrl || failed) return <BrandCover type={r.type} />;
  return (
    <img src={r.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)}
      className="h-full w-full bg-white object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]" />
  );
}

export function ResourceCard({ r, compact = false }: { r: Resource; compact?: boolean }) {
  const { open, busy } = useResourceOpener();
  const fresh = freshness(r);
  const external = !r.managed && !!r.viewUrl;
  const viewing = busy === `${r.id}:view`;
  const downloading = busy === `${r.id}:download`;
  const Icon = FORMAT_ICON[r.format ?? "other"];
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[15px] bg-card text-card-foreground shadow-[0_10px_28px_-14px_rgba(0,0,0,0.45)] ring-1 ring-black/5 transition-shadow hover:shadow-[0_16px_36px_-14px_rgba(0,0,0,0.55)]">
      <button type="button" onClick={() => open(r, "view")} aria-hidden="true" tabIndex={-1}
        className={cn("relative block w-full overflow-hidden bg-[#f0f2f5]", compact ? "aspect-[2/1]" : "aspect-[16/10]")}>
        <Cover r={r} />
        {fresh && <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow">{fresh}</span>}
      </button>
      {/* Charcoal title bar, as on Yavrio's own collateral cards. */}
      <div className="flex min-h-14 items-center gap-2.5 bg-[#2e2e2e] px-4 py-3 text-white">
        <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
        <h3 className="line-clamp-2 min-w-0 text-[15px] font-semibold leading-snug">{r.title}</h3>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        {!compact && r.description && <p className="line-clamp-2 text-[13px] text-muted-foreground">{r.description}</p>}
        <p className={cn("truncate text-xs text-muted-foreground", !compact && r.description && "mt-1.5")}>
          {[r.format && FORMAT_LABEL[r.format], r.erp.map(erpShort).join(" and "), regionLabel(r.regions)].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          <Button size="sm" onClick={() => open(r, "view")} disabled={viewing} aria-label={`${external ? "Open" : "View"} ${r.title}`}>
            {viewing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : external ? <ExternalLink className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            {external ? "Open" : "View"}
          </Button>
          {r.downloadUrl !== null && (
            <Button size="sm" variant="outline" onClick={() => open(r, "download")} disabled={downloading} aria-label={`Download ${r.title}`}>
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}Download
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ResourceGrid({ items, className }: { items: Resource[]; className?: string }) {
  return (
    <ul className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((r) => <li key={r.id} className="min-w-0"><ResourceCard r={r} /></li>)}
    </ul>
  );
}

/** Sideways-scrolling row of cards with arrow buttons on larger screens. */
export function ResourceCarousel({ items, label }: { items: Resource[]; label: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current; if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => { update(); }, [update, items.length]);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow = "absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#2e2e2e]/90 text-white shadow-lg ring-1 ring-white/15 transition hover:bg-[#2e2e2e] md:flex";
  return (
    <div className="relative">
      {!edges.start && <button type="button" onClick={() => scroll(-1)} className={cn(arrow, "-left-2")} aria-label={`Scroll ${label} left`}><ChevronLeft className="h-5 w-5" /></button>}
      <ul ref={ref} onScroll={update} aria-label={label}
        className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((r) => <li key={r.id} className="w-[78%] shrink-0 snap-start sm:w-[300px]"><ResourceCard r={r} /></li>)}
      </ul>
      {!edges.end && <button type="button" onClick={() => scroll(1)} className={cn(arrow, "-right-2")} aria-label={`Scroll ${label} right`}><ChevronRight className="h-5 w-5" /></button>}
    </div>
  );
}
