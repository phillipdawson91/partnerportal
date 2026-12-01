import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel, Pill } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { usePortal } from "@/components/portal/usePortal";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import { fmtDate } from "@/lib/format";
import { Avatar } from "@/components/portal/Avatar";
import { ACTIVITIES } from "@/config/bips";
import { JOB_ROLES, TEAM_CAP } from "@/config/team";
import type { JobRole } from "@/types/portal";

export const Route = createFileRoute("/_portal/team")({
  head: () => ({ meta: [{ title: "Team | Yavrio Partner Portal" }, { name: "description", content: "Manage who at your firm can use the portal." }] }),
  component: () => <NeedsPartner>{(pid) => <Team pid={pid} />}</NeedsPartner>,
});

function Team({ pid }: { pid: string }) {
  const { canAdminTeam, me } = usePortal();
  const t = useQuery(q.team(pid));
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Admin" | "Member">("Member");
  const [name, setName] = useState("");
  const [jobRole, setJobRole] = useState<JobRole>("Sales");
  const full = (t.data?.length ?? 0) >= TEAM_CAP;
  const refresh = () => qc.invalidateQueries({ queryKey: ["team", pid] });
  const invite = useMutation({
    mutationFn: () => portalApi.inviteUser({ email: email.trim(), role, name, jobRole }),
    onSuccess: () => { toast.success("Invite sent."); setEmail(""); setName(""); void refresh(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => portalApi.removeUser(id),
    onSuccess: () => { toast.success("Removed."); void refresh(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });

  return (
    <>
      <PageHeader title="Team" intro={`Your firm is one team. Up to ${TEAM_CAP} people can join, and Bips are shared by everyone.`} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        {canAdminTeam && (
          <Panel title="Invite a colleague" action={<span className="text-[13px] text-muted-foreground">{t.data?.length ?? 0} of {TEAM_CAP} places used</span>}>
            {full ? <p className="text-[15px]">Your team is full. Remove someone to make room for a new colleague.</p> : (<>
            <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_auto_auto_auto] lg:items-end" onSubmit={(e) => { e.preventDefault(); invite.mutate(); }}>
              <div className="space-y-1.5"><Label htmlFor="inv-name">Name</Label><Input id="inv-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="inv">Work email</Label><Input id="inv" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-job">Job role</Label>
                <Select value={jobRole} onValueChange={(v) => setJobRole(v as JobRole)}>
                  <SelectTrigger id="inv-job" className="lg:w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>{JOB_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-role">Portal access</Label>
                <Select value={role} onValueChange={(v) => setRole(v as "Admin" | "Member")}>
                  <SelectTrigger id="inv-role" className="sm:w-36"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="Member">Member</SelectItem><SelectItem value="Admin">Admin</SelectItem></SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={invite.isPending}>Send invite</Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">Invites only work for email addresses at your firm.</p>
            </>)}
          </Panel>
        )}
        <Panel>
          {t.isLoading ? <ListSkeleton rows={3} /> : t.error ? <ErrorState error={t.error} onRetry={() => t.refetch()} />
            : !t.data?.length ? <EmptyState title="Just you so far" body="Partnerships work best as a team. Invite a colleague to get started." />
            : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Job role</TableHead><TableHead>Email</TableHead><TableHead>Access</TableHead><TableHead>Last sign-in</TableHead>{canAdminTeam && <TableHead><span className="sr-only">Actions</span></TableHead>}</TableRow></TableHeader>
                  <TableBody>
                    {t.data.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium"><span className="inline-flex items-center gap-2"><Avatar name={m.name} className="h-8 w-8 text-[13px]" />{m.name}</span></TableCell>
                        <TableCell>{m.jobRole}</TableCell>
                        <TableCell>{m.email}</TableCell>
                        <TableCell><Pill tone={m.role === "Admin" ? "good" : "neutral"}>{m.role}</Pill></TableCell>
                        <TableCell>{m.lastSignIn ? fmtDate(m.lastSignIn) : "Invited"}</TableCell>
                        {canAdminTeam && (
                          <TableCell className="text-right">
                            {m.email !== me?.email && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Remove ${m.name}`}><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader><AlertDialogTitle>Remove {m.name}?</AlertDialogTitle><AlertDialogDescription>They will no longer be able to sign in to the portal.</AlertDialogDescription></AlertDialogHeader>
                                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => remove.mutate(m.id)}>Remove</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
        </Panel>
        <ActivityFeed pid={pid} />
      </div>
    </>
  );
}

/** What the team has been doing. No counts or rankings: roles differ, so we never compare people. */
function ActivityFeed({ pid }: { pid: string }) {
  const r = useQuery(q.referrals(pid, {}));
  const b = useQuery(q.bips(pid));
  const items = useMemo(() => {
    const refs = (r.data ?? []).map((x) => ({ id: `r${x.id}`, who: x.referredBy, text: `referred ${x.customer}`, date: x.referredOn }));
    const missions = (b.data?.events ?? []).filter((e) => e.memberName && e.activity !== "referral_received" && e.activity !== "first_referral" && e.status !== "Declined")
      .map((e) => ({ id: e.id, who: e.memberName!, text: e.status === "Pending" ? `claimed: ${ACTIVITIES[e.activity].label}` : `completed: ${ACTIVITIES[e.activity].label}`, date: e.date }));
    return [...refs, ...missions].sort((a, c) => c.date.localeCompare(a.date)).slice(0, 8);
  }, [r.data, b.data]);
  return (
    <Panel title="Team activity">
      {r.isLoading || b.isLoading ? <ListSkeleton rows={3} /> : !items.length
        ? <EmptyState title="No activity yet" body="Refer a customer and it will show up here for the whole team." />
        : (
          <ul className="divide-y">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <Avatar name={i.who} className="h-8 w-8 text-[13px]" />
                <p className="min-w-0 flex-1 truncate"><span className="font-medium">{i.who.split(" ")[0]}</span> {i.text}</p>
                <span className="shrink-0 text-[13px] text-muted-foreground">{fmtDate(i.date)}</span>
              </li>
            ))}
          </ul>
        )}
    </Panel>
  );
}
