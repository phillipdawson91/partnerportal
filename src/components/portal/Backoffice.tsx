import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ExternalLink, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, ListSkeleton, Panel, Pill } from "./states";
import { Bips } from "./Bips";
import { ACTIVITIES } from "@/config/bips";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import { MessageAlerts } from "./MessageAlerts";

export function BackofficeInbox() {
  const threads = useQuery(q.adminThreads());
  const [pid, setPid] = useState<string | null>(() => new URLSearchParams(window.location.search).get("partner"));
  const active = pid ?? threads.data?.[0]?.partnerId ?? null;
  if (threads.isLoading) return <Panel><ListSkeleton rows={5} /></Panel>;
  if (threads.error) return <Panel><ErrorState error={threads.error} onRetry={() => threads.refetch()} /></Panel>;
  if (!threads.data?.length) return <Panel><EmptyState title="No partners yet" /></Panel>;
  return (
    <>
    <div className="mb-4"><MessageAlerts who="a partner" /></div>
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      <Panel className="p-2">
        <ul aria-label="Conversations">
          {threads.data.map((t) => (
            <li key={t.partnerId}>
              <button type="button" onClick={() => setPid(t.partnerId)} aria-current={active === t.partnerId}
                className={cn("w-full rounded-lg p-3 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active === t.partnerId && "bg-muted")}>
                <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{t.partnerName}</span>{t.awaitingReply && <Pill tone="amber">Needs reply</Pill>}</div>
                <p className="truncate text-xs text-muted-foreground">{t.last ? `${t.last.author}: ${t.last.text}` : "No messages yet"}</p>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      {active && <Thread pid={active} name={threads.data.find((t) => t.partnerId === active)?.partnerName ?? ""} />}
    </div>
    </>
  );
}

function Thread({ pid, name }: { pid: string; name: string }) {
  const qc = useQueryClient();
  const msgs = useQuery(q.adminMessages(pid));
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [msgs.data?.length]);
  const send = useMutation({
    mutationFn: () => portalApi.adminReply(pid, text.trim()),
    onSuccess: () => { setText(""); void qc.invalidateQueries({ queryKey: ["admin", "messages", pid] }); void qc.invalidateQueries({ queryKey: ["admin", "threads"] }); void qc.invalidateQueries({ queryKey: ["messages", pid] }); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  return (
    <Panel title={name} className="flex flex-col">
      <div className="max-h-[26rem] min-h-[12rem] flex-1 space-y-3 overflow-y-auto" aria-live="polite">
        {msgs.isLoading ? <ListSkeleton rows={3} /> : msgs.error ? <ErrorState error={msgs.error} /> : msgs.data?.length ? msgs.data.map((m) => (
          <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.from === "yavrio" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
            <p className="text-xs font-semibold opacity-80">{m.author} · {new Date(m.sentAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
            <p>{m.text}</p>
          </div>
        )) : <p className="text-sm text-muted-foreground">No messages with this partner yet.</p>}
        <div ref={end} />
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(); }}>
        <label htmlFor="reply" className="sr-only">Reply to {name}</label>
        <Textarea id="reply" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Reply to ${name}`}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        <Button type="submit" size="icon" aria-label="Send reply" disabled={!text.trim() || send.isPending}><Send className="h-4 w-4" /></Button>
      </form>
    </Panel>
  );
}

export function BackofficeFeedback() {
  const list = useQuery(q.adminFeedback());
  return (
    <Panel title="Updates from partners about their referrals">
      {list.isLoading ? <ListSkeleton rows={4} /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
        : !list.data?.length ? <EmptyState title="No updates yet" body="When a partner tells us a deal has changed, it shows here." />
        : (
          <ul className="space-y-3">
            {list.data.map((f) => (
              <li key={f.id} className="rounded-2xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{f.customer} <span className="text-sm font-normal text-muted-foreground">{f.reference} · {f.partnerName}</span></p>
                  <Pill tone={f.kind === "Deal not going ahead" ? "bad" : "neutral"}>{f.kind}</Pill>
                </div>
                <p className="mt-2 text-sm">{f.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">{f.author} · {fmtDate(f.date)}</p>
              </li>
            ))}
          </ul>
        )}
    </Panel>
  );
}

export function BackofficeBips() {
  const qc = useQueryClient();
  const queue = useQuery(q.adminBipsQueue());
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["admin", "bipsQueue"] }); void qc.invalidateQueries({ queryKey: ["bips"] }); };
  const decide = useMutation({
    mutationFn: (v: { pid: string; id: string; approve: boolean }) => portalApi.adminDecideClaim(v.pid, v.id, v.approve),
    onSuccess: (_, v) => { toast.success(v.approve ? "Bips awarded." : "Claim declined."); refresh(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  const fulfil = useMutation({
    mutationFn: (v: { pid: string; id: string }) => portalApi.adminFulfilRedemption(v.pid, v.id),
    onSuccess: () => { toast.success("Marked as sent."); refresh(); },
    onError: (e) => toast.error(friendlyMessage(e)),
  });
  if (queue.isLoading) return <Panel><ListSkeleton rows={4} /></Panel>;
  if (queue.error || !queue.data) return <Panel><ErrorState error={queue.error} onRetry={() => queue.refetch()} /></Panel>;
  const { claims, redemptions } = queue.data;
  return (
    <div className="space-y-6">
      <Panel title="Claims to check">
        {!claims.length ? <EmptyState title="Nothing to check" /> : (
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Partner</TableHead><TableHead>Activity</TableHead><TableHead>Bips</TableHead><TableHead>Sent</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
            <TableBody>{claims.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.partnerName}</TableCell>
                <TableCell>{ACTIVITIES[c.activity].label}{c.url && <a href={c.url} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-sm text-primary underline">Link<ExternalLink className="h-3 w-3" aria-hidden /></a>}</TableCell>
                <TableCell><Bips n={c.bips} /></TableCell>
                <TableCell>{fmtDate(c.date)}</TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  <Button size="sm" variant="ghost" aria-label={`Decline claim from ${c.partnerName}`} onClick={() => decide.mutate({ pid: c.partnerId, id: c.id, approve: false })}><X className="h-4 w-4" /></Button>
                  <Button size="sm" onClick={() => decide.mutate({ pid: c.partnerId, id: c.id, approve: true })}><Check className="h-4 w-4" aria-hidden />Approve</Button>
                </TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        )}
      </Panel>
      <Panel title="Bip Rewards to send">
        {!redemptions.length ? <EmptyState title="No Bip Rewards waiting" /> : (
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Partner</TableHead><TableHead>Bip Reward</TableHead><TableHead>Bips</TableHead><TableHead>Requested</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
            <TableBody>{redemptions.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.partnerName}</TableCell><TableCell>{r.rewardName}</TableCell>
                <TableCell><Bips n={r.bips} /></TableCell><TableCell>{fmtDate(r.date)}</TableCell>
                <TableCell className="text-right"><Button size="sm" onClick={() => fulfil.mutate({ pid: r.partnerId, id: r.id })}>Mark as sent</Button></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        )}
      </Panel>
    </div>
  );
}
