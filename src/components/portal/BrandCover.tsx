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

/** Small stable hash so a resource always gets the same look. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Light Deck washes: Yavrio White with Electric Blue, Pink and Light Green tints only.
const WASHES = [
  "radial-gradient(90% 120% at 0% 0%, rgba(12,239,246,0.24), transparent 55%), radial-gradient(80% 110% at 100% 100%, rgba(255,78,219,0.16), transparent 60%), linear-gradient(120deg, #effcf7, #f7f4fb)",
  "radial-gradient(80% 120% at 100% 0%, rgba(255,78,219,0.14), transparent 60%), radial-gradient(90% 120% at 0% 100%, rgba(12,239,246,0.26), transparent 55%), linear-gradient(200deg, #f7f4fb, #eefcf8)",
  "radial-gradient(60% 90% at 74% 55%, rgba(12,239,246,0.30), transparent 70%), linear-gradient(160deg, #f4fbf9, #f0f2f5 70%, #f8f1f9)",
  "linear-gradient(115deg, #f1fbf7 0%, #e3f8ef 38%, #f6fcfb 38.2%, #f4f7fb 100%), radial-gradient(70% 90% at 100% 100%, rgba(255,78,219,0.10), transparent 60%)",
  "radial-gradient(100% 140% at 50% 120%, rgba(6,175,110,0.16), transparent 60%), radial-gradient(70% 100% at 0% 0%, rgba(12,239,246,0.18), transparent 60%), linear-gradient(180deg, #f6f8fb, #eef9f5)",
];

/** Background details behind the illustration. */
function Decor({ kind }: { kind: number }) {
  switch (kind) {
    case 1: // dotted grid
      return <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(rgba(6,155,99,0.18)_1.2px,transparent_1.3px)] [background-size:12px_12px] [mask-image:linear-gradient(90deg,transparent,black_40%)]" />;
    case 2: // concentric rings
      return <div className="absolute right-[8%] top-1/2 h-[150%] aspect-square -translate-y-1/2 rounded-full border border-[#06af6e]/15 shadow-[0_0_0_18px_rgba(12,239,246,0.06),0_0_0_40px_rgba(6,175,110,0.05)]" />;
    case 3: // glass shards, like the Light Deck's layered panes
      return <>
        <div className="absolute -right-6 top-[-30%] h-[160%] w-[38%] rotate-[24deg] bg-gradient-to-b from-white/70 to-[#06af6e]/10 shadow-[0_0_30px_rgba(6,155,99,0.08)]" />
        <div className="absolute right-[24%] top-[-40%] h-[170%] w-[12%] rotate-[24deg] bg-gradient-to-b from-[#0ceff6]/20 to-transparent" />
      </>;
    case 4: // soft diagonal light bands
      return <div className="absolute inset-y-0 right-0 w-[55%] bg-[linear-gradient(115deg,transparent_0%,rgba(6,175,110,0.08)_40%,transparent_41%,transparent_58%,rgba(12,239,246,0.10)_59%,transparent_74%)]" />;
    default:
      return null;
  }
}

/**
 * Card cover in the style of the "Yavrio Light Deck" (Brand guidelines 2.0): Yavrio White
 * washed with brand tints, the supplied logo top-left (1.5), and a brand-green illustration of
 * what the document is about. `seed` varies the wash, background detail, tilt, size and, for
 * some topics, the illustration itself (never mirrored: arrows and charts must read the right way) so neighbouring cards on the same topic still look different.
 */
export function BrandCover({ resource, seed = 0, showLogo = false, className }: { resource: Pick<Resource, "id" | "title" | "type">; seed?: number; showLogo?: boolean; className?: string }) {
  const h = seedOf(`${resource.id}|${resource.title}`) + seed * 2654435761;
  const pick = (n: number, shift: number) => ((h >>> shift) + seed) % n;
  const wash = WASHES[pick(WASHES.length, 3)]!;
  const decor = pick(5, 7);
  const tilt = (pick(9, 13) - 4) * 1.5; // -6..6 degrees
  const scale = 0.92 + pick(5, 17) * 0.035; // 0.92..1.06
  const lift = pick(3, 19) * 4; // px
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-[#f3fbf8]", className)} aria-hidden>
      <div className="absolute inset-0" style={{ backgroundImage: wash }} />
      <Decor kind={decor} />
      {showLogo && <img src="/logo-dark.png" alt="" className="absolute left-3.5 top-3.5 z-10 h-[13%] max-h-5 w-auto" />}
      <div className="absolute bottom-[-6%] right-[2%] h-[108%] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.04]">
        <TopicArt topic={topicFor(resource, h)} className="h-full w-auto drop-shadow-sm"
          style={{ transform: `translateY(-${lift}px) rotate(${tilt}deg) scale(${scale})` }} />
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
