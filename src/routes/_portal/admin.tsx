import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel, Pill, healthTone } from "@/components/portal/states";
import { usePortal } from "@/components/portal/usePortal";
import { useAuth } from "@/auth/AuthProvider";
import { BRACKETS, USE_MOCKS, friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import { BackofficeInbox as Inbox, BackofficeFeedback as FeedbackList, BackofficeBips as BipsQueue } from "@/components/portal/Backoffice";
import { BackofficeCampaigns, BackofficeStreakBips } from "@/components/portal/BackofficeCampaigns";
import { ERPS, REGIONS, RESOURCE_TYPES } from "@/config/resources";
import type { NewsItem, PartnerSummary, Resource } from "@/types/portal";

export const Route = createFileRoute("/_portal/admin")({
  head: () => ({ meta: [{ title: "Back office | Yavrio Partner Portal" }, { name: "description", content: "Yavrio staff tools for managing partners." }] }),
  component: Admin,
});

function Admin() {
  const { isStaff } = usePortal();
  if (!isStaff) return <EmptyState title="You do not have access to this page." action={<Button asChild><Link to="/home">Go home</Link></Button>} />;
  return (
    <>
      <PageHeader title="Back office" intro="Yavrio staff only. Manage partners, reply to messages and handle Bip Rewards." />
      <Tabs defaultValue={new URLSearchParams(window.location.search).get("tab") === "inbox" ? "inbox" : "partners"}>
        <TabsList className="flex-wrap h-auto"><TabsTrigger value="partners">Partners</TabsTrigger><TabsTrigger value="inbox">Messages</TabsTrigger><TabsTrigger value="feedback">Referral updates</TabsTrigger><TabsTrigger value="bips">Bips</TabsTrigger><TabsTrigger value="campaigns">Campaigns</TabsTrigger><TabsTrigger value="news">News</TabsTrigger><TabsTrigger value="resources">Resources</TabsTrigger></TabsList>
        <TabsContent value="partners"><PartnerList /></TabsContent>
        <TabsContent value="inbox"><Inbox /></TabsContent>
        <TabsContent value="feedback"><FeedbackList /></TabsContent>
        <TabsContent value="bips"><BipsQueue /><BackofficeStreakBips /></TabsContent>
        <TabsContent value="campaigns"><BackofficeCampaigns /></TabsContent>
        <TabsContent value="news"><NewsEditor /></TabsContent>
        <TabsContent value="resources"><ResourceEditor /></TabsContent>
      </Tabs>
    </>
  );
}

function PartnerList() {
  const list = useQuery(q.adminPartners());
  const { setImpersonation } = useAuth();
  const navigate = useNavigate();
  const [s, setS] = useState("");
  const [editing, setEditing] = useState<PartnerSummary | null>(null);
  const rows = useMemo(() => (list.data ?? []).filter((p) => p.name.toLowerCase().includes(s.toLowerCase())), [list.data, s]);
  const view = useMutation({
    mutationFn: (id: string) => portalApi.adminImpersonate(id),
    onSuccess: (r) => { setImpersonation({ ...r, edit: false }); void navigate({ to: "/home" }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });

  return (
    <Panel>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input aria-label="Search partners" placeholder="Search partners" className="pl-9" value={s} onChange={(e) => setS(e.target.value)} />
      </div>
      {list.isLoading ? <ListSkeleton rows={5} /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
        : !rows.length ? <EmptyState title="No partners found" />
        : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Partner</TableHead><TableHead>Stage</TableHead><TableHead>Bracket</TableHead><TableHead>Health</TableHead><TableHead>Referrals this quarter</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.stage}</TableCell>
                    <TableCell>{BRACKETS[p.bracket].name}</TableCell>
                    <TableCell><Pill tone={healthTone(p.health)}>{p.health}</Pill></TableCell>
                    <TableCell>{p.referralsThisQuarter} of {BRACKETS[p.bracket].target}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(p)} aria-label={`Edit next step for ${p.name}`}><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" onClick={() => view.mutate(p.id)} disabled={view.isPending}><Eye className="h-4 w-4" aria-hidden />View as partner</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      {editing && <NextStepDialog partner={editing} onClose={() => setEditing(null)} />}
    </Panel>
  );
}

function NextStepDialog({ partner, onClose }: { partner: PartnerSummary; onClose: () => void }) {
  const qc = useQueryClient();
  const current = useQuery({ queryKey: ["admin", "nextStep", partner.id], queryFn: () => portalApi.adminGetNextStep(partner.id) });
  const [text, setText] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => portalApi.adminUpdateNextStep(partner.id, text ?? current.data ?? ""),
    onSuccess: () => { toast.success("Next step saved."); void qc.invalidateQueries({ queryKey: ["partner", partner.id] }); void qc.invalidateQueries({ queryKey: ["admin"] }); onClose(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Next step for {partner.name}</DialogTitle><DialogDescription>Shown on the partner's Home page.</DialogDescription></DialogHeader>
        <Label htmlFor="ns" className="sr-only">Next step</Label>
        {current.isLoading ? <ListSkeleton rows={1} /> : <Textarea id="ns" rows={4} value={text ?? current.data ?? ""} onChange={(e) => setText(e.target.value)} />}
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewsEditor() {
  const n = useQuery(q.news());
  const qc = useQueryClient();
  const [edit, setEdit] = useState<NewsItem | null>(null);
  const done = () => { void qc.invalidateQueries({ queryKey: ["news"] }); setEdit(null); };
  const save = useMutation({ mutationFn: (i: NewsItem) => portalApi.adminSaveNews(i), onSuccess: () => { toast.success("Saved."); done(); }, onError: (e) => toast.error(friendlyMessage(e)) });
  const del = useMutation({ mutationFn: (id: string) => portalApi.adminDeleteNews(id), onSuccess: done, onError: (e) => toast.error(friendlyMessage(e)) });
  return (
    <Panel title="News items" action={<Button size="sm" onClick={() => setEdit({ id: `n-${Date.now()}`, title: "", summary: "", date: new Date().toISOString().slice(0, 10), url: "" })}><Plus className="h-4 w-4" aria-hidden />Add</Button>}>
      {n.isLoading ? <ListSkeleton /> : !n.data?.length ? <EmptyState title="No news yet" /> : (
        <ul className="divide-y">{n.data.map((i) => (
          <li key={i.id} className="flex items-center gap-2 py-3">
            <span className="flex-1"><span className="font-medium">{i.title}</span> <span className="text-xs text-muted-foreground">{i.date}</span></span>
            <Button size="icon" variant="ghost" aria-label={`Edit ${i.title}`} onClick={() => setEdit(i)}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={`Delete ${i.title}`} onClick={() => del.mutate(i.id)}><Trash2 className="h-4 w-4" /></Button>
          </li>))}</ul>
      )}
      {edit && (
        <Dialog open onOpenChange={(o) => !o && setEdit(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>News item</DialogTitle><DialogDescription>The newest three show on Home.</DialogDescription></DialogHeader>
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(edit); }}>
              {(["title", "summary", "date", "url"] as const).map((k) => (
                <div key={k} className="space-y-1.5"><Label htmlFor={`news-${k}`} className="capitalize">{k === "url" ? "Link" : k}</Label>
                  {k === "summary" ? <Textarea id={`news-${k}`} value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} required />
                    : <Input id={`news-${k}`} type={k === "date" ? "date" : k === "url" ? "url" : "text"} value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} required={k !== "url"} />}
                </div>
              ))}
              <DialogFooter><Button type="submit" disabled={save.isPending}>Save</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </Panel>
  );
}

/** Where marketing publishes collateral. Shown to staff instead of the URL editor once SharePoint is connected. */
const LIBRARY_URL = import.meta.env.VITE_RESOURCE_LIBRARY_URL ?? "";

function ResourceEditor() {
  if (!USE_MOCKS) return (
    <Panel title="Resources">
      <p className="text-sm text-muted-foreground">Resources come straight from the partner library in SharePoint. Add, replace or remove a file there and the portal shows the change within five minutes. Put files in the folder for their category; anything in a folder or file named DRAFT or INTERNAL stays hidden from partners.</p>
      {LIBRARY_URL && <Button asChild className="mt-4"><a href={LIBRARY_URL} target="_blank" rel="noreferrer">Open the partner library</a></Button>}
    </Panel>
  );
  return <MockResourceEditor />;
}

function MockResourceEditor() {
  const r = useQuery(q.resources());
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Resource | null>(null);
  const done = () => { void qc.invalidateQueries({ queryKey: ["resources"] }); setEdit(null); };
  const save = useMutation({ mutationFn: (i: Resource) => portalApi.adminSaveResource(i), onSuccess: () => { toast.success("Saved."); done(); }, onError: (e) => toast.error(friendlyMessage(e)) });
  const del = useMutation({ mutationFn: (id: string) => portalApi.adminDeleteResource(id), onSuccess: done, onError: (e) => toast.error(friendlyMessage(e)) });
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <Panel title="Resource manifest" action={<Button size="sm" onClick={() => setEdit({ id: `res-${Date.now()}`, title: "", type: "Sales and product info", erp: [...ERPS], regions: ["UK"], thumbnailUrl: "", viewUrl: "", downloadUrl: "" })}><Plus className="h-4 w-4" aria-hidden />Add</Button>}>
      {r.isLoading ? <ListSkeleton /> : !r.data?.length ? <EmptyState title="No resources yet" /> : (
        <ul className="divide-y">{r.data.map((i) => (
          <li key={i.id} className="flex items-center gap-2 py-3">
            <span className="flex-1"><span className="font-medium">{i.title}</span> <span className="text-xs text-muted-foreground">{i.type}</span></span>
            <Button size="icon" variant="ghost" aria-label={`Edit ${i.title}`} onClick={() => setEdit(i)}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={`Delete ${i.title}`} onClick={() => del.mutate(i.id)}><Trash2 className="h-4 w-4" /></Button>
          </li>))}</ul>
      )}
      {edit && (
        <Dialog open onOpenChange={(o) => !o && setEdit(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Resource</DialogTitle><DialogDescription>Demo editor. In production, files are managed in the SharePoint partner library.</DialogDescription></DialogHeader>
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate({ ...edit, downloadUrl: edit.downloadUrl || null }); }}>
              <div className="space-y-1.5"><Label htmlFor="res-title">Title</Label><Input id="res-title" required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="res-type">Type</Label>
                <Select value={edit.type} onValueChange={(v) => setEdit({ ...edit, type: v as Resource["type"] })}><SelectTrigger id="res-type"><SelectValue /></SelectTrigger>
                  <SelectContent>{RESOURCE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select>
              </div>
              <fieldset><legend className="mb-1 text-sm font-medium">ERP</legend><div className="flex flex-wrap gap-3">{ERPS.map((v) => (
                <label key={v} className="flex items-center gap-2 text-sm"><Checkbox checked={edit.erp.includes(v)} onCheckedChange={() => setEdit({ ...edit, erp: toggle(edit.erp, v) })} />{v}</label>))}</div></fieldset>
              <fieldset><legend className="mb-1 text-sm font-medium">Regions</legend><div className="flex flex-wrap gap-3">{REGIONS.map((v) => (
                <label key={v} className="flex items-center gap-2 text-sm"><Checkbox checked={edit.regions.includes(v)} onCheckedChange={() => setEdit({ ...edit, regions: toggle(edit.regions, v) })} />{v}</label>))}</div></fieldset>
              {(["thumbnailUrl", "viewUrl", "downloadUrl"] as const).map((k) => (
                <div key={k} className="space-y-1.5"><Label htmlFor={`res-${k}`}>{k === "thumbnailUrl" ? "Thumbnail URL" : k === "viewUrl" ? "View URL" : "Download URL (optional)"}</Label>
                  <Input id={`res-${k}`} type="url" required={k !== "downloadUrl"} value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></div>
              ))}
              <DialogFooter><Button type="submit" disabled={save.isPending}>Save</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </Panel>
  );
}
