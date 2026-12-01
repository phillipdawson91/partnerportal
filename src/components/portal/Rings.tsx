import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface Ring { key: string; label: string; value: number; target: number; detail: string; tone: "refer" | "activate" | "grow" }
const TONE = { refer: "text-ring-refer", activate: "text-ring-activate", grow: "text-ring-grow" } as const;
const COLOUR = { refer: "var(--ring-refer)", activate: "var(--ring-activate)", grow: "var(--ring-grow)" } as const;
const GEOMETRY = {
  refer: { x: 0, y: 0, width: 256, height: 201 },
  activate: { x: 32, y: 25.125, width: 192, height: 150.75 },
  grow: { x: 64, y: 50.25, width: 128, height: 100.5 },
} as const;
const pct = (r: Ring) => Math.min(1, Math.max(0, r.target ? r.value / r.target : 0));

/** Three nested Yavrio marks form one Apple Fitness style quarterly progress visual. */
export function Rings({ rings }: { rings: Ring[] }) {
  const [on, setOn] = useState(false);
  const uid = useId().replace(/:/g, "");
  useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-8 sm:flex-row sm:gap-12 lg:gap-16">
      <svg viewBox="0 0 256 201" className="h-auto w-[248px] shrink-0 sm:w-[280px]" aria-hidden="true">
        <defs>
          {rings.map((r, i) => {
            const g = GEOMETRY[r.tone];
            return (
              <g key={r.key}>
                {(["track", "fill"] as const).map((kind) => (
                  <filter key={kind} id={`${uid}-${r.key}-${kind}`} colorInterpolationFilters="sRGB">
                    <feFlood floodColor={COLOUR[r.tone]} floodOpacity={kind === "track" ? 0.14 : 1} result="colour" />
                    <feComposite in="colour" in2="SourceAlpha" operator="in" />
                  </filter>
                ))}
                <filter id={`${uid}-${r.key}-halo`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
                  <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="halo" />
                  <feFlood floodColor="var(--card)" result="haloColour" />
                  <feComposite in="haloColour" in2="halo" operator="in" />
                </filter>
                <clipPath id={`${uid}-${r.key}-clip`}>
                  <rect x={g.x} y={g.y} width={g.width} height={g.height}
                    style={{ transform: `translateY(${on ? g.height * (1 - pct(r)) : g.height}px)`, transitionDelay: `${i * 120}ms` }}
                    className="transition-transform duration-[800ms] ease-out motion-reduce:transition-none" />
                </clipPath>
              </g>
            );
          })}
        </defs>
        {rings.map((r) => {
          const g = GEOMETRY[r.tone];
          const image = { href: "/logo-mark.png", ...g, preserveAspectRatio: "xMidYMid meet" } as const;
          return (
            <g key={r.key}>
              {r.tone !== "refer" && <image {...image} filter={`url(#${uid}-${r.key}-halo)`} />}
              <image {...image} filter={`url(#${uid}-${r.key}-track)`} />
              <image {...image} filter={`url(#${uid}-${r.key}-fill)`} clipPath={`url(#${uid}-${r.key}-clip)`} />
            </g>
          );
        })}
      </svg>

      <ul className="w-full max-w-xs space-y-5 sm:w-64">
        {rings.map((r) => (
          <li key={r.key} className="flex items-start gap-3">
            <span className={cn("mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-current", TONE[r.tone])} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-4">
                <p className={cn("text-[13px] font-semibold uppercase tracking-wider", TONE[r.tone])}>{r.label}</p>
                <p className="text-[13px] font-semibold tabular-nums text-muted-foreground">{Math.round(pct(r) * 100)}%</p>
              </div>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-foreground">{r.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
