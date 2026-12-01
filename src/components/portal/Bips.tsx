import { cn } from "@/lib/utils";

/** The Bips mark: a little percent-sign coin with a smile. */
export function BipIcon({ className }: { className?: string; "aria-hidden"?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("inline-block h-4 w-4 shrink-0", className)} aria-hidden>
      <circle cx="12" cy="12" r="11" className="fill-primary" />
      <circle cx="12" cy="12" r="9" className="fill-none stroke-primary-foreground/30" strokeWidth="1" />
      <circle cx="8.3" cy="8.6" r="2" className="fill-primary-foreground" />
      <circle cx="15.7" cy="15.4" r="2" className="fill-primary-foreground" />
      <path d="M16.2 7.2 7.8 16.8" className="stroke-primary-foreground" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.6 18.6q2.4 1.3 4.8 0" className="fill-none stroke-primary-foreground/80" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function Bips({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold tabular-nums", className)}>
      <BipIcon />{n.toLocaleString("en-GB")}<span className="sr-only"> Bips</span>
    </span>
  );
}

/** A jar that fills towards the next reward. */
export function BipsJar({ progress, className }: { progress: number; className?: string }) {
  const p = Math.min(1, Math.max(0, progress));
  const top = 30, bottom = 112, y = bottom - (bottom - top) * p;
  return (
    <svg viewBox="0 0 100 120" className={cn("h-40 w-auto", className)} role="img" aria-label={`Jar ${Math.round(p * 100)}% full`}>
      <defs>
        <clipPath id="jar-body"><path d="M22 30h56q6 0 6 8v66q0 10-10 10H26q-10 0-10-10V38q0-8 6-8z" /></clipPath>
      </defs>
      <rect x="28" y="8" width="44" height="12" rx="3" className="fill-muted-foreground/50" />
      <rect x="24" y="20" width="52" height="10" rx="2" className="fill-muted" />
      <g clipPath="url(#jar-body)">
        <rect x="0" y="0" width="100" height="120" className="fill-muted/60" />
        <rect x="0" y={y} width="100" height={120 - y} className="fill-primary transition-all duration-700" />
        {p > 0.05 && [[34, 0.8], [58, 0.55], [46, 0.3], [66, 0.85]].map(([x, f], i) => (
          <circle key={i} cx={x} cy={bottom - (bottom - y) * (f as number)} r="5" className="fill-primary-foreground/25" />
        ))}
      </g>
      <path d="M22 30h56q6 0 6 8v66q0 10-10 10H26q-10 0-10-10V38q0-8 6-8z" className="fill-none stroke-foreground/40" strokeWidth="2" />
      <path d="M24 44v50" className="stroke-background/60" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
