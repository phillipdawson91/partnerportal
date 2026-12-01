import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ChevronDown, Lock, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, PageHeader } from "@/components/portal/states";
import { NeedsPartner } from "@/components/portal/NeedsPartner";
import { Bips } from "@/components/portal/Bips";
import { q } from "@/services/queries";
import { ACTIVITIES } from "@/config/bips";
import { JOURNEY_LEVELS, type JourneyLevel } from "@/config/journey";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Journey, JourneyStage } from "@/types/portal";

export const Route = createFileRoute("/_portal/journey")({
  head: () => ({ meta: [
    { title: "Journey | Yavrio Partner Portal" },
    { name: "description", content: "Your six partner levels, what each one means and how to unlock the next." },
    { property: "og:title", content: "Journey | Yavrio Partner Portal" },
    { property: "og:description", content: "Your six partner levels and how to unlock the next." },
  ] }),
  component: () => <NeedsPartner>{(pid) => <JourneyPage pid={pid} />}</NeedsPartner>,
});

function JourneyPage({ pid }: { pid: string }) {
  const j = useQuery(q.journey(pid));
  return (
    <>
      <PageHeader title="Journey" intro="Complete each mission to unlock the next level." />
      <div>
        {j.isLoading ? <Skeleton className="h-40 w-full" /> : j.error ? <ErrorState error={j.error} onRetry={() => j.refetch()} /> : j.data && <JourneyBody j={j.data} />}
      </div>
    </>
  );
}

function JourneyBody({ j }: { j: Journey }) {
  const currentIndex = Math.max(0, JOURNEY_LEVELS.findIndex((level) => level.stage === j.current));
  const currentLevel = JOURNEY_LEVELS[currentIndex]!;
  const [open, setOpen] = useState<JourneyStage[]>([]);
  const toggle = (stage: JourneyStage) =>
    setOpen((prev) => (prev.includes(stage) ? prev.filter((s) => s !== stage) : [...prev, stage]));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
      <div className="min-w-0 rounded-2xl bg-accent p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Level {currentIndex + 1} of {JOURNEY_LEVELS.length}</p>
        <p className="mt-1 text-2xl font-semibold">{currentLevel.stage}</p>
        <p className="mt-3 text-sm">{currentLevel.mission}</p>
        {currentLevel.rewards.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
            {currentLevel.rewards.map((a) => <span key={a}>+<Bips n={ACTIVITIES[a].bips} /></span>)}
          </p>
        )}
        <Progress value={((currentIndex + 1) / JOURNEY_LEVELS.length) * 100} className="mt-5 h-2" aria-label="Journey progress" />
      </div>

      <ol className="divide-y rounded-2xl border bg-card">
        {JOURNEY_LEVELS.map((level, i) => (
          <LevelRow key={level.stage} level={level} index={i} currentIndex={currentIndex}
            reachedOn={j.steps.find((s) => s.stage === level.stage)?.reachedOn}
            current={level.stage === j.current}
            open={open.includes(level.stage)}
            onToggle={() => toggle(level.stage)} />
        ))}
      </ol>
    </div>
  );
}

function LevelRow({ level, index, currentIndex, reachedOn, current, open, onToggle }: {
  level: JourneyLevel;
  index: number;
  currentIndex: number;
  reachedOn: string | null | undefined;
  current: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const done = !!reachedOn && !current;
  const panelId = `journey-panel-${index}`;
  const buttonId = `journey-button-${index}`;
  const label = done ? "What you did" : current ? "Your mission" : "To unlock";

  return (
    <li aria-current={current ? "step" : undefined}>
      <button type="button" id={buttonId} aria-expanded={open} aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
          current ? "bg-primary text-primary-foreground" : done ? "bg-accent text-primary" : "bg-muted text-muted-foreground")}>
          {done ? <Check className="h-4 w-4" aria-hidden /> : current ? <Sparkles className="h-4 w-4" aria-hidden /> : index < currentIndex ? index + 1 : <Lock className="h-3.5 w-3.5" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block font-medium", !done && !current && "text-muted-foreground")}>{level.stage}</span>
          <span className={cn("block text-sm text-muted-foreground", !open && "truncate")}>{level.description}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">{reachedOn ? fmtDate(reachedOn) : "Locked"}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
      </button>

      <div id={panelId} role="region" aria-labelledby={buttonId}
        className={cn("grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <div className="px-4 pb-5 pl-16 text-sm">
            <p><span className="font-semibold">{label}:</span> {level.mission}</p>
            {level.rewards.length > 0 && (
              <p className="mt-3 flex flex-wrap items-center gap-3 text-muted-foreground">
                <span>Rewards:</span>
                {level.rewards.map((a) => <span key={a}>+<Bips n={ACTIVITIES[a].bips} /></span>)}
              </p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
