import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState, ListSkeleton, Panel, Pill } from "./states";
import { BRACKETS, friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import { REGIONS } from "@/config/resources";
import { STREAK_MILESTONES } from "@/config/bips";
import { boostLabel, isActive } from "@/lib/campaigns";
import { fmtDate } from "@/lib/format";
import type { Bracket, Campaign, CampaignEligibility, Region, StreakBips } from "@/types/portal";

const today = () => new Date().toISOString().slice(0, 10);
const blank = (): Campaign => ({ id: `cmp-${Date.now()}`, name: "", description: "", start: today(), end: today(), eligibility: { kind: "all" }, boost: { kind: "multiplier", factor: 2 } });
const who = (e: CampaignEligibility) =>
  e.kind === "all" ? "All partners" : e.kind === "bracket" ? `Brackets ${e.brackets.join(", ")}` : e.kind === "territory" ? e.territories.join(", ") : `${e.partnerIds.length} selected partners`;

export function BackofficeCampaigns() {
  const list = useQuery(q.adminCampaigns());
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Campaign | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => portalApi.adminDeleteCampaign(id),
    onSuccess: () => { toast.success("Campaign deleted."); void qc.invalidateQueries({ queryKey: ["admin", "campaigns"] }); void qc.invalidateQueries({ queryKey: ["campaigns"] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Panel title="Campaigns" action={<Button size="sm" onClick={() => setEdit(blank())}><Plus className="h-4 w-4" aria-hidden />New campaign</Button>}>
      {list.isLoading ? <ListSkeleton rows={3} /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
        : !list.data?.length ? <EmptyState title="No campaigns yet" body="Create a time-limited boost to give partners a reason to act now." />
        : (
          <ul className="divide-y">
            {list.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name} {isActive(c) ? <Pill tone="good">Active</Pill> : <Pill>{c.end < today() ? "Ended" : "Scheduled"}</Pill>}</p>
                  <p className="text-[13px] text-muted-foreground">{boostLabel(c)} · {who(c.eligibility)} · {fmtDate(c.start)} to {fmtDate(c.end)}</p>
                </div>
                <Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => setEdit(c)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => del.mutate(c.id)}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        )}
      {edit && <CampaignDialog initial={edit} onClose={() => setEdit(null)} />}
    </Panel>
  );
}

function toggle<T>(list: T[], v: T, on: boolean) { return on ? [...new Set([...list, v])] : list.filter((x) => x !== v); }

function CampaignDialog({ initial, onClose }: { initial: Campaign; onClose: () => void }) {
  const [c, setC] = useState<Campaign>(initial);
  const partners = useQuery(q.adminPartners());
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => {
      if (!c.name.trim()) throw new Error("name");
      if (c.end < c.start) throw new Error("dates");
      return portalApi.adminSaveCampaign(c);
    },
    onSuccess: () => { toast.success("Campaign saved."); void qc.invalidateQueries({ queryKey: ["admin", "campaigns"] }); void qc.invalidateQueries({ queryKey: ["campaigns"] }); onClose(); },
    onError: (e) => toast.error(e instanceof Error && e.message === "name" ? "Give the campaign a name." : e instanceof Error && e.message === "dates" ? "The end date must be after the start date." : friendlyMessage(e)),
  });
  const e = c.eligibility;
  const set = (p: Partial<Campaign>) => setC((x) => ({ ...x, ...p }));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{initial.name ? `Edit ${initial.name}` : "New campaign"}</DialogTitle></DialogHeader>
        <form className="grid gap-4" onSubmit={(ev) => { ev.preventDefault(); save.mutate(); }}>
          <div className="space-y-1.5"><Label htmlFor="c-name">Name</Label><Input id="c-name" value={c.name} onChange={(x) => set({ name: x.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="c-desc">Description</Label><Textarea id="c-desc" rows={2} value={c.description} onChange={(x) => set({ description: x.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="c-start">Start</Label><Input id="c-start" type="date" value={c.start} onChange={(x) => set({ start: x.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="c-end">End</Label><Input id="c-end" type="date" value={c.end} onChange={(x) => set({ end: x.target.value })} /></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-who">Eligible partners</Label>
            <Select value={e.kind} onValueChange={(k) => set({ eligibility: k === "all" ? { kind: "all" } : k === "bracket" ? { kind: "bracket", brackets: [] } : k === "territory" ? { kind: "territory", territories: [] } : { kind: "partners", partnerIds: [] } })}>
              <SelectTrigger id="c-who"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All partners</SelectItem><SelectItem value="bracket">By bracket</SelectItem><SelectItem value="territory">By territory</SelectItem><SelectItem value="partners">Selected partners</SelectItem></SelectContent>
            </Select>
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
              {e.kind === "bracket" && (Object.keys(BRACKETS) as Bracket[]).map((b) => (
                <label key={b} className="flex items-center gap-2 text-[13px]"><Checkbox checked={e.brackets.includes(b)} onCheckedChange={(on) => set({ eligibility: { kind: "bracket", brackets: toggle(e.brackets, b, !!on) } })} />{BRACKETS[b].name}</label>
              ))}
              {e.kind === "territory" && REGIONS.map((r) => (
                <label key={r} className="flex items-center gap-2 text-[13px]"><Checkbox checked={e.territories.includes(r as Region)} onCheckedChange={(on) => set({ eligibility: { kind: "territory", territories: toggle(e.territories, r as Region, !!on) } })} />{r}</label>
              ))}
              {e.kind === "partners" && (partners.data ?? []).map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-[13px]"><Checkbox checked={e.partnerIds.includes(p.id)} onCheckedChange={(on) => set({ eligibility: { kind: "partners", partnerIds: toggle(e.partnerIds, p.id, !!on) } })} />{p.name}</label>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-boost">Boost</Label>
            <Select value={c.boost.kind} onValueChange={(k) => set({ boost: k === "multiplier" ? { kind: "multiplier", factor: 2 } : { kind: "bonus", mission: "", bips: 250 } })}>
              <SelectTrigger id="c-boost"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="multiplier">Multiply Bips on referrals</SelectItem><SelectItem value="bonus">Fixed bonus mission</SelectItem></SelectContent>
            </Select>
            {c.boost.kind === "multiplier" ? (
              <div className="flex items-center gap-2 pt-1"><Label htmlFor="c-x" className="text-[13px]">Multiplier</Label><Input id="c-x" type="number" min={1.5} max={5} step={0.5} className="w-24" value={c.boost.factor} onChange={(x) => set({ boost: { kind: "multiplier", factor: Number(x.target.value) || 1 } })} /></div>
            ) : (
              <div className="grid grid-cols-[1fr_7rem] gap-2 pt-1">
                <Input aria-label="Mission" placeholder="Mission, e.g. Refer a Canadian customer" value={c.boost.mission} onChange={(x) => c.boost.kind === "bonus" && set({ boost: { ...c.boost, mission: x.target.value } })} />
                <Input aria-label="Bonus Bips" type="number" min={0} value={c.boost.bips} onChange={(x) => c.boost.kind === "bonus" && set({ boost: { ...c.boost, bips: Number(x.target.value) || 0 } })} />
              </div>
            )}
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={save.isPending}>Save campaign</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BackofficeStreakBips() {
  const v = useQuery(q.streakBips());
  const qc = useQueryClient();
  const [draft, setDraft] = useState<StreakBips | null>(null);
  const cur = draft ?? v.data;
  const save = useMutation({
    mutationFn: () => portalApi.adminSetStreakBips(cur!),
    onSuccess: () => { toast.success("Streak Bips saved."); setDraft(null); void qc.invalidateQueries({ queryKey: ["streakBips"] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Panel title="Streak milestone Bips" className="mt-5">
      {!cur ? <ListSkeleton rows={1} /> : (
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          {STREAK_MILESTONES.map((m) => (
            <div key={m} className="space-y-1.5"><Label htmlFor={`sb-${m}`}>{m} months</Label>
              <Input id={`sb-${m}`} type="number" min={0} className="w-28" value={cur[m]} onChange={(e) => setDraft({ ...cur, [m]: Number(e.target.value) || 0 })} /></div>
          ))}
          <Button type="submit" disabled={save.isPending || !draft}>Save</Button>
        </form>
      )}
    </Panel>
  );
}
