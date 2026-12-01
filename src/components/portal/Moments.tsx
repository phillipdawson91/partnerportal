import { useEffect, useState } from "react";
import { Award, Flame, Gift, Linkedin, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { download, makeBadge } from "./badge";

export interface Achievement {
  key: string; kind: "level" | "ring" | "streak" | "afford"; headline: string; body: string;
  level?: { n: number; stage: string };
}
const ICON = { level: Award, ring: Target, streak: Flame, afford: Gift } as const;
const PRIORITY = { level: 0, streak: 1, ring: 2, afford: 3 } as const;

/**
 * Full-screen moment, shown once per achievement. On the very first visit only the most important one shows,
 * so a partner is not flooded with history.
 */
export function Moments({ storageKey, achievements, partnerName }: { storageKey: string; achievements: Achievement[] | null; partnerName: string }) {
  const [queue, setQueue] = useState<Achievement[]>([]);
  useEffect(() => {
    if (!achievements) return;
    const raw = localStorage.getItem(storageKey);
    const seen = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
    let unseen = achievements.filter((a) => !seen.has(a.key)).sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind]);
    if (!raw && unseen.length) {
      unseen.slice(1).forEach((a) => seen.add(a.key));
      localStorage.setItem(storageKey, JSON.stringify([...seen]));
      unseen = unseen.slice(0, 1);
    }
    setQueue(unseen);
  }, [achievements, storageKey]);

  const current = queue[0];
  const dismiss = () => {
    if (!current) return;
    const seen = new Set<string>(JSON.parse(localStorage.getItem(storageKey) ?? "[]") as string[]);
    seen.add(current.key);
    localStorage.setItem(storageKey, JSON.stringify([...seen]));
    setQueue((q) => q.slice(1));
  };
  useEffect(() => {
    if (!current) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  if (!current) return null;
  const Icon = ICON[current.kind];
  const share = async () => {
    if (!current.level) return;
    const url = await makeBadge({ partnerName, level: current.level.n, stage: current.level.stage, year: new Date().getFullYear() });
    download(url, `yavrio-partner-level-${current.level.n}.png`);
    window.open("https://www.linkedin.com/feed/?shareActive=true", "_blank", "noopener");
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="moment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6 backdrop-blur-xl animate-moment-fade">
      {current.kind === "level" && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => (
            <span key={i} className="absolute h-1.5 w-1.5 rounded-full bg-campaign/60 animate-particle"
              style={{ left: `${10 + ((i * 53) % 80)}%`, top: `${55 + ((i * 29) % 30)}%`, animationDelay: `${(i * 0.37) % 2.6}s` }} />
          ))}
        </div>
      )}
      <div className="relative flex max-w-sm flex-col items-center text-center">
        <span className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-campaign/40 bg-card shadow-soft animate-moment-in">
          <Icon className="h-12 w-12 text-campaign" strokeWidth={1.5} aria-hidden />
        </span>
        <h2 id="moment-title" className="mt-8 text-[32px] font-semibold leading-10 tracking-tight">{current.headline}</h2>
        <p className="mt-2 text-muted-foreground">{current.body}</p>
        <Button size="lg" className="mt-8 min-w-40" onClick={dismiss} autoFocus>Continue</Button>
        {current.level && (
          <button type="button" onClick={() => void share()} className="mt-4 inline-flex items-center gap-2 text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            <Linkedin className="h-4 w-4" aria-hidden />Share on LinkedIn
          </button>
        )}
      </div>
    </div>
  );
}
