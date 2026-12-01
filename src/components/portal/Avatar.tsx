import { initials } from "@/config/team";
import { cn } from "@/lib/utils";

/** Small initials avatar. Shows who did something, never how much. */
export function Avatar({ name, className }: { name?: string | null | undefined; className?: string }) {
  if (!name) return null;
  return (
    <span title={name} aria-label={name} role="img"
      className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-muted text-[11px] font-semibold text-foreground", className)}>
      {initials(name)}
    </span>
  );
}
