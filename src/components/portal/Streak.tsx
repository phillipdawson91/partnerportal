import { fmtMonth } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Streak } from "@/types/portal";

const LABEL = { made: "referral made", missed: "missed", frozen: "protected by a streak freeze", current: "in progress" } as const;

/** Last 12 months: filled = referral made, empty = missed, ring = this month, dashed = freeze used. */
export function StreakDots({ streak }: { streak: Streak }) {
  return (
    <ol className="flex items-center justify-between gap-1" aria-label="Last 12 months">
      {streak.months.map((m) => (
        <li key={m.month} title={`${fmtMonth(m.month)}: ${m.state === "current" && m.made ? "referral made" : LABEL[m.state]}`}>
          <span className="sr-only">{fmtMonth(m.month)}: {m.state === "current" && m.made ? "referral made" : LABEL[m.state]}</span>
          <span aria-hidden className={cn("block h-3 w-3 rounded-full",
            m.state === "made" && "bg-primary",
            m.state === "missed" && "bg-border",
            m.state === "frozen" && "border-2 border-dashed border-muted-foreground",
            m.state === "current" && (m.made ? "bg-primary ring-2 ring-primary ring-offset-2 ring-offset-card" : "border-2 border-primary"))} />
        </li>
      ))}
    </ol>
  );
}
