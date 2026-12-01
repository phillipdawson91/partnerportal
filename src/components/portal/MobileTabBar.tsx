import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ListChecks, Map as MapIcon, Menu } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { BipIcon } from "./Bips";
import type { NavIcon, InternalPath } from "@/config/nav";
import { cn } from "@/lib/utils";

const TABS: { title: string; url: InternalPath; icon: NavIcon }[] = [
  { title: "Home", url: "/home", icon: Home },
  { title: "Referrals", url: "/referrals", icon: ListChecks },
  { title: "Bips", url: "/rewards", icon: BipIcon },
  { title: "Journey", url: "/journey", icon: MapIcon },
];

/** Thumb-friendly bottom bar on phones. "More" opens the full menu. */
export function MobileTabBar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { setOpenMobile } = useSidebar();
  const item = "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium";
  return (
    <nav aria-label="Quick menu" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex h-16">
        {TABS.map(({ title, url, icon: Icon }) => {
          const active = path === url || path.startsWith(`${url}/`);
          return (
            <Link key={url} to={url} aria-current={active ? "page" : undefined}
              className={cn(item, active ? "text-primary" : "text-muted-foreground")}>
              <Icon className="h-5 w-5" aria-hidden />{title}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpenMobile(true)} className={cn(item, "text-muted-foreground")}>
          <Menu className="h-5 w-5" aria-hidden />More
        </button>
      </div>
    </nav>
  );
}
