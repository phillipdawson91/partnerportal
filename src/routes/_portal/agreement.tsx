import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, ListSkeleton, PageHeader, Panel, Pill } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { q } from "@/services/queries";
import { fmtDate, pct } from "@/lib/format";

export const Route = createFileRoute("/_portal/agreement")({
  head: () => ({ meta: [{ title: "Our agreement | Yavrio Partner Portal" }, { name: "description", content: "Your partner agreement, commission and rules of engagement." }] }),
  component: () => <NeedsPartner>{(pid) => <Agreement pid={pid} />}</NeedsPartner>,
});

function Agreement({ pid }: { pid: string }) {
  const a = useQuery(q.agreement(pid));
  const tone = a.data?.status === "Signed" ? "good" : a.data?.status === "Declined" ? "bad" : a.data?.status === "Sent for signature" ? "amber" : "neutral";
  return (
    <>
      <PageHeader title="Our agreement" />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Agreement status">
          {a.isLoading ? <ListSkeleton rows={2} /> : a.error ? <ErrorState error={a.error} onRetry={() => a.refetch()} /> : a.data && (
            <>
              <Pill tone={tone}>{a.data.status}</Pill>
              {a.data.signedOn && <p className="mt-3 text-sm">Signed on {fmtDate(a.data.signedOn)}</p>}
              {a.data.downloadUrl && (
                <Button asChild className="mt-4"><a href={a.data.downloadUrl} target="_blank" rel="noreferrer"><Download className="h-4 w-4" aria-hidden />Download signed agreement</a></Button>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-sm">
                <div><dt className="text-muted-foreground">Commission rate</dt><dd className="text-xl font-bold">{pct(a.data.commissionRate)}</dd></div>
                <div><dt className="text-muted-foreground">Referral commitment</dt><dd className="font-semibold">{a.data.referralCommitment}</dd></div>
              </dl>
            </>
          )}
        </Panel>
        <Panel title="Rules of engagement">
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>Yavrio works with many people across your firm.</li>
            <li>Ask your partner manager if you want a single point of contact.</li>
            <li>Customer data is handled under the agreement.</li>
            <li>Changes to a signed Statement of Work are called change requests.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
