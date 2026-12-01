import {
  Award, BookOpen, Calculator, MousePointerClick, Palette, Presentation, Scale, Tag, Target, Video,
  type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/types/portal";
import { cn } from "@/lib/utils";

export const TYPE_ICON: Record<ResourceType, LucideIcon> = {
  "Sales and product info": Presentation, "Sales plays": Target, "Customer stories": Award,
  "Interactive demos": MousePointerClick, Webinars: Video, "How-to guides": BookOpen, Pricing: Tag,
  "Tools and calculators": Calculator, "Brand assets": Palette, Legal: Scale,
};

/**
 * Cover for a resource with no preview image of its own, in the style of the
 * "Yavrio Light Deck" (Brand guidelines 2.0): Yavrio White, an Electric Blue tint
 * bottom-left and a Pink tint bottom-right, the supplied logo top-left (1.5), and
 * the category icon in brand greens. Nothing here redraws the logo.
 */
export function BrandCover({ type, className }: { type: ResourceType; className?: string }) {
  const Icon = TYPE_ICON[type];
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-[#f0f2f5]", className)} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_100%,rgba(12,239,246,0.38),transparent_60%),radial-gradient(70%_70%_at_100%_100%,rgba(255,78,219,0.16),transparent_65%)]" />
      <img src="/logo-dark.png" alt="" className="absolute left-4 top-4 h-5 w-auto" />
      <div className="absolute -bottom-3 right-5 flex h-[64%] items-end">
        <div className="flex aspect-square h-full items-center justify-center rounded-[15px] bg-gradient-to-br from-[#06af6e] to-[#069b63] shadow-[0_12px_30px_-12px_rgba(6,155,99,0.7)]">
          <Icon className="h-1/2 w-1/2 text-white" strokeWidth={1.6} />
        </div>
      </div>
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
