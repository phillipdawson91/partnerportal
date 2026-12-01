import {
  Award, BookOpen, Calculator, MousePointerClick, Palette, Presentation, Scale, Tag, Target, Video,
  type LucideIcon,
} from "lucide-react";
import type { Resource, ResourceType } from "@/types/portal";
import { TopicArt, topicFor } from "@/components/portal/Illustrations";
import { cn } from "@/lib/utils";

export const TYPE_ICON: Record<ResourceType, LucideIcon> = {
  "Sales and product info": Presentation, "Sales plays": Target, "Customer stories": Award,
  "Interactive demos": MousePointerClick, Webinars: Video, "How-to guides": BookOpen, Pricing: Tag,
  "Tools and calculators": Calculator, "Brand assets": Palette, Legal: Scale,
};

/**
 * Card cover in the style of the "Yavrio Light Deck" (Brand guidelines 2.0): Yavrio White
 * washed with Electric Blue and Pink, the supplied logo top-left (1.5), and a brand-green
 * illustration of what the document is about.
 */
export function BrandCover({ resource, className }: { resource: Pick<Resource, "title" | "type">; className?: string }) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-[#f3fbf8]", className)} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(12,239,246,0.22),transparent_55%),radial-gradient(80%_110%_at_100%_100%,rgba(255,78,219,0.16),transparent_60%),linear-gradient(120deg,#effcf7,#f7f4fb)]" />
      <div className="absolute inset-y-0 right-0 w-[42%] bg-[linear-gradient(115deg,transparent_0%,rgba(6,175,110,0.07)_40%,transparent_41%,transparent_60%,rgba(12,239,246,0.08)_61%,transparent_75%)]" />
      <img src="/logo-dark.png" alt="" className="absolute left-3.5 top-3.5 h-[13%] max-h-5 w-auto" />
      <TopicArt topic={topicFor(resource)} className="absolute bottom-[-6%] right-[2%] h-[108%] w-auto drop-shadow-sm transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.04]" />
    </div>
  );
}

/**
 * Background of a "Yavrio Dark Deck" panel (Brand guidelines 2.0): Charcoal with an
 * Electric Blue glow, a Pink corner and the Yavrio icon as a ghosted tint (1.4).
 */
export function DarkDeckBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(40%_70%_at_62%_45%,rgba(12,239,246,0.16),transparent_70%),radial-gradient(30%_45%_at_100%_100%,rgba(255,78,219,0.22),transparent_70%)]" />
      <img src="/logo-mark.png" alt="" className="absolute -right-10 -top-6 h-[140%] max-h-[420px] w-auto opacity-[0.08]" />
    </div>
  );
}
