import { useQuery } from "@tanstack/react-query";
import { Zap } from "lucide-react";
import { q } from "@/services/queries";
import { boostLabel, daysLeft } from "@/lib/campaigns";

/** Slim banner for active campaigns. Magenta is reserved for campaigns and unlock moments. */
export function CampaignBanner({ pid }: { pid: string }) {
  const c = useQuery(q.campaigns(pid));
  if (!c.data?.length) return null;
  return (
    <div className="mb-6 grid gap-2">
      {c.data.map((x) => {
        const d = daysLeft(x);
        return (
          <div key={x.id} role="status" className="flex items-center gap-3 rounded-2xl border border-campaign/30 bg-campaign/8 px-4 py-2.5 text-[15px]">
            <Zap className="h-4 w-4 shrink-0 text-campaign" aria-hidden />
            <span className="min-w-0 truncate"><strong className="font-semibold">{boostLabel(x)}</strong><span className="text-muted-foreground"> · {d === 0 ? "Last day" : `${d} ${d === 1 ? "day" : "days"} left`}</span></span>
          </div>
        );
      })}
    </div>
  );
}
