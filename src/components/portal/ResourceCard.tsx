import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft, ChevronRight, Download, File, FileSpreadsheet, FileText, Film, FolderArchive,
  Image as ImageIcon, Link2, Loader2, MousePointerClick, Presentation, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BrandCover } from "@/components/portal/BrandCover";
import { FORMAT_LABEL } from "@/config/resources";
import { cardMeta, freshness } from "@/lib/resources";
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

export function ResourceCard({ r, seed = 0, showLogo = false }: { r: Resource; compact?: boolean; seed?: number; showLogo?: boolean }) {
  const { open, busy } = useResourceOpener();
  const fresh = freshness(r);
  const external = !r.managed && !!r.viewUrl;
  const viewing = busy === `${r.id}:view`;
  const downloading = busy === `${r.id}:download`;
  const Icon = FORMAT_ICON[r.format ?? "other"];
  const meta = cardMeta(r, r.format ? FORMAT_LABEL[r.format] : undefined);
  const copy = async () => {
    try { await navigator.clipboard.writeText(r.viewUrl); toast.success("Link copied. Paste it into your email to the customer."); }
    catch { toast.error("Could not copy the link. Open it and copy the address instead."); }
  };
  const action = "flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0ceff6]";
  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[15px] bg-[#2e2e2e] text-white shadow-[0_14px_30px_-16px_rgba(0,0,0,0.7)] ring-1 ring-white/5 transition-transform duration-300 hover:-translate-y-0.5">
      {/* One click target for the whole card: preview in the portal, or open the demo/link. */}
      <button type="button" onClick={() => open(r, "view")} disabled={viewing} title={r.description ?? r.title}
        aria-label={`${external ? "Open" : "View"} ${r.title}. ${meta}`} className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0ceff6]">
        <div className="relative aspect-[23/10] w-full overflow-hidden rounded-t-[15px]">
          <BrandCover resource={r} seed={seed} showLogo={showLogo} />
          {fresh && <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow">{fresh}</span>}
          {viewing && <span className="absolute inset-0 flex items-center justify-center bg-white/60"><Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden /></span>}
        </div>
        <span className="flex min-h-[64px] flex-1 items-start gap-2.5 py-3 pl-4 pr-12">
          <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
          <span className="min-w-0">
            <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{r.title}</span>
            <span className="mt-1 block truncate text-xs text-white/60">{meta}</span>
          </span>
        </span>
      </button>
      <div className="absolute bottom-3 right-3 flex items-center">
        {external ? (
          <button type="button" onClick={() => void copy()} aria-label={`Copy link to ${r.title}`} title="Copy link to send to a customer" className={action}>
            <Link2 className="h-4 w-4" aria-hidden />
          </button>
        ) : r.downloadUrl !== null && (
          <button type="button" onClick={() => open(r, "download")} disabled={downloading} aria-label={`Download ${r.title}`} title="Download" className={action}>
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
          </button>
        )}
      </div>
    </article>
  );
}

export function ResourceGrid({ items, className }: { items: Resource[]; className?: string }) {
  return (
    <ul className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((r, i) => <li key={r.id} className="min-w-0"><ResourceCard r={r} seed={i} /></li>)}
    </ul>
  );
}

/** Sideways-scrolling row of cards with arrow buttons on larger screens. */
export function ResourceCarousel({ items, label, showLogo = false }: { items: Resource[]; label: string; showLogo?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current; if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => { update(); }, [update, items.length]);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#3a3a3a] text-[#0ceff6] shadow-lg ring-1 ring-white/10 transition hover:bg-[#444] md:flex";
  return (
    <div className="relative md:px-12">
      {!edges.start && <button type="button" onClick={() => scroll(-1)} className={cn(arrow, "left-0")} aria-label={`Scroll ${label} left`}><ChevronLeft className="h-5 w-5" /></button>}
      <ul ref={ref} onScroll={update} aria-label={label}
        className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((r, i) => <li key={r.id} className="w-[80%] shrink-0 snap-start sm:w-[330px]"><ResourceCard r={r} seed={i} showLogo={showLogo} /></li>)}
      </ul>
      {!edges.end && <button type="button" onClick={() => scroll(1)} className={cn(arrow, "right-0")} aria-label={`Scroll ${label} right`}><ChevronRight className="h-5 w-5" /></button>}
    </div>
  );
}
