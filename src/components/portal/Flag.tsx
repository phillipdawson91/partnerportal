import type { Region } from "@/types/portal";
import { REGION_FLAG } from "@/config/regions";
import { cn } from "@/lib/utils";

/** A small rounded flag for a region, decorative next to its name. */
export function Flag({ region, className }: { region: Region; className?: string }) {
  return <img src={REGION_FLAG[region]} alt="" aria-hidden className={cn("inline-block h-[1em] w-auto shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]", className)} />;
}
