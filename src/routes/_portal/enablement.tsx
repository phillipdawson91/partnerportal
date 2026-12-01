import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Panel, Pill } from "@/components/portal/states";
import { ResourceCard } from "@/components/portal/ResourceCard";
import { usePortal } from "@/components/portal/usePortal";
import { friendlyMessage, portalApi } from "@/services/portalApi";
import { q } from "@/services/queries";
import type { Enablement } from "@/types/portal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_portal/enablement")({
  head: () => ({ meta: [{ title: "Enablement | Yavrio Partner Portal" }, { name: "description", content: "A short learning path to sell, demo and set up Yavrio." }] }),
  component: EnablementPage,
});

function EnablementPage() {
  const { me } = usePortal();
  const userId = me?.id ?? "";
  const e = useQuery({ ...q.enablement(userId), enabled: !!userId });
  const qc = useQueryClient();
  const key = q.enablement(userId).queryKey;
  const mark = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => portalApi.setModuleComplete(id, done),
    // Tick immediately; roll back if the API says no.
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<Enablement>(key);
      if (before) qc.setQueryData<Enablement>(key, { ...before, completed: done ? [...new Set([...before.completed, id])] : before.completed.filter((x) => x !== id) });
      return { before };
    },
    onError: (err, _v, ctx) => { if (ctx?.before) qc.setQueryData(key, ctx.before); toast.error(friendlyMessage(err)); },
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  });

  if (e.isLoading) return <><PageHeader title="Enablement" /><ListSkeleton rows={6} /></>;
  if (e.error) return <><PageHeader title="Enablement" /><ErrorState error={e.error} onRetry={() => e.refetch()} /></>;
  const modules = [...(e.data?.modules ?? [])].sort((a, b) => a.step - b.step);
  const done = new Set(e.data?.completed ?? []);
  const finished = modules.filter((m) => done.has(m.id)).length;
  const next = modules.find((m) => !done.has(m.id));
  const minutesLeft = modules.filter((m) => !done.has(m.id)).reduce((s, m) => s + m.minutes, 0);

  return (
    <>
      <PageHeader title="Enablement" intro="A short path from first look to first customer. Work through it at your own pace; your progress is saved." />
      {!modules.length ? <EmptyState title="The learning path is on its way" body="Your partner manager will let you know when it is ready." /> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <Panel className="lg:col-span-1 lg:self-start" title="Your progress">
            <p className="text-3xl font-semibold tabular-nums">{finished}<span className="text-lg text-muted-foreground"> / {modules.length}</span></p>
            <p className="mt-1 text-sm text-muted-foreground">{finished === modules.length ? "Path complete. Nicely done." : `About ${minutesLeft} minutes to go.`}</p>
            <Progress value={(finished / modules.length) * 100} className="mt-4 h-2" aria-label="Learning path progress" />
            {next && <p className="mt-4 text-sm"><span className="text-muted-foreground">Up next: </span><span className="font-medium">{next.title}</span></p>}
          </Panel>

          <div className="min-w-0 lg:col-span-2">
            <Accordion type="multiple" defaultValue={next ? [next.id] : []} className="space-y-3">
              {modules.map((m) => {
                const complete = done.has(m.id);
                return (
                  <AccordionItem key={m.id} value={m.id} className="rounded-2xl border border-border/70 bg-card px-5 shadow-soft">
                    <AccordionTrigger className="gap-3 py-4 text-left hover:no-underline">
                      <span className="flex min-w-0 items-center gap-3">
                        <span aria-hidden className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                          complete ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                          {complete ? <Check className="h-4 w-4" /> : m.step}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold">{m.title}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{m.minutes} min</span>
                            <span>{m.audience}</span>
                            {complete && <span className="text-primary">Complete</span>}
                          </span>
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-5">
                      <p className="text-sm text-muted-foreground">{m.summary}</p>
                      <ul className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                        {m.resources.map((r, i) => <li key={r.id} className="min-w-0"><ResourceCard r={r} seed={i} compact /></li>)}
                      </ul>
                      <div className="mt-4 flex items-center gap-3">
                        <Button variant={complete ? "outline" : "default"} size="sm" onClick={() => mark.mutate({ id: m.id, done: !complete })}>
                          {complete ? "Mark as not done" : <><GraduationCap className="h-4 w-4" aria-hidden />Mark as complete</>}
                        </Button>
                        {complete && <Pill tone="good">Done</Pill>}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
        </div>
      )}
    </>
  );
}
