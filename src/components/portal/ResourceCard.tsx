import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Download, ExternalLink, Eye, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pill } from "@/components/portal/states";
import { FORMAT_LABEL, TYPE_THUMBNAILS } from "@/config/resources";
import { erpShort, freshness, regionLabel } from "@/lib/resources";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import type { Resource, ResourceLinkKind } from "@/types/portal";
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

export function ResourceCard({ r, compact = false }: { r: Resource; compact?: boolean }) {
  const { open, busy } = useResourceOpener();
  const fresh = freshness(r);
  const external = !r.managed && !!r.viewUrl;
  const viewing = busy === `${r.id}:view`;
  const downloading = busy === `${r.id}:download`;
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-shadow hover:shadow-md">
      {!compact && (
        <button type="button" onClick={() => open(r, "view")} className="relative block" aria-hidden="true" tabIndex={-1}>
          <img src={r.thumbnailUrl || TYPE_THUMBNAILS[r.type]} alt="" loading="lazy" referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.src = TYPE_THUMBNAILS[r.type]; }}
            className="aspect-video w-full bg-muted object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          {fresh && <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow">{fresh}</span>}
        </button>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill>{r.type}</Pill>
          {compact && fresh && <Pill tone="good">{fresh}</Pill>}
        </div>
        <h3 className="mt-2 font-semibold leading-snug">{r.title}</h3>
        {r.description && <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{r.description}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">{[r.format && FORMAT_LABEL[r.format], r.erp.map(erpShort).join(" and "), regionLabel(r.regions)].filter(Boolean).join(" · ")}</span>
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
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
    <ul className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((r) => <li key={r.id} className="min-w-0"><ResourceCard r={r} /></li>)}
    </ul>
  );
}
