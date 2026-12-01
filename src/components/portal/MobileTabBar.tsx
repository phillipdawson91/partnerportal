import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, GraduationCap, HelpCircle, Home, ListChecks, Map as MapIcon, MapPin, Menu } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { BipIcon } from "./Bips";
import type { NavIcon, InternalPath } from "@/config/nav";
import { isOn, type Feature } from "@/config/features";
import { cn } from "@/lib/utils";

const CANDIDATES: { title: string; url: InternalPath; icon: NavIcon; feature: Feature }[] = [
  { title: "Home", url: "/home", icon: Home, feature: "home" },
  { title: "Referrals", url: "/referrals", icon: ListChecks, feature: "referrals" },
  { title: "Bips", url: "/rewards", icon: BipIcon, feature: "rewards" },
  { title: "Journey", url: "/journey", icon: MapIcon, feature: "journey" },
  // Without the gamified Home, the regional hub is the partner's home.
  { title: isOn("home") ? "Region" : "Home", url: "/regions", icon: isOn("home") ? MapPin : Home, feature: "regions" },
  { title: "Library", url: "/resources", icon: BookOpen, feature: "resources" },
  { title: "Learn", url: "/enablement", icon: GraduationCap, feature: "enablement" },
  { title: "Help", url: "/help", icon: HelpCircle, feature: "help" },
];
/** Up to four switched-on pages, in the original order (Home, Referrals, Bips, Journey) when all are on. */
const TABS = CANDIDATES.filter((t) => isOn(t.feature)).slice(0, 4);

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
