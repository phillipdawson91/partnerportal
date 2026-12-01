import {
  BarChart3, BookOpen, FileSignature, GraduationCap, HelpCircle, Home, LineChart, ListChecks,
  Map as MapIcon, MapPin, Send, Users,
} from "lucide-react";
import type { ComponentType } from "react";
import { BipIcon } from "@/components/portal/Bips";
import { REFER_URL } from "./links";
import { FEATURES, type Feature } from "./features";

/** Anything that renders a small line icon: a lucide icon or the Bips mark. */
export type NavIcon = ComponentType<{ className?: string }>;

/** Every in-app page the sidebar can link to. */
export type InternalPath =
  | "/home" | "/journey" | "/referrals" | "/earnings" | "/reports" | "/rewards"
  | "/resources" | "/regions" | "/enablement" | "/agreement" | "/team" | "/help" | "/admin";

export type NavItem =
  | { title: string; url: InternalPath; icon: NavIcon; feature: Feature; external?: false }
  | { title: string; url: string; icon: NavIcon; feature: Feature; external: true };

/**
 * Sidebar order. "Refer a customer" leaves the portal: the referral form lives
 * on yavr.io, so it opens in a new tab and is never shown as the current page.
 */
export const NAV_ITEMS: NavItem[] = [
  { title: "Home", url: "/home", icon: Home, feature: "home" },
  { title: "Journey", url: "/journey", icon: MapIcon, feature: "journey" },
  { title: "Refer a customer", url: REFER_URL, icon: Send, feature: "refer", external: true },
  { title: "My referrals", url: "/referrals", icon: ListChecks, feature: "referrals" },
  { title: "Earnings", url: "/earnings", icon: LineChart, feature: "earnings" },
  { title: "Reports", url: "/reports", icon: BarChart3, feature: "reports" },
  { title: "Bip Rewards", url: "/rewards", icon: BipIcon, feature: "rewards" },
  { title: "Library", url: "/resources", icon: BookOpen, feature: "resources" },
  { title: "Your region", url: "/regions", icon: MapPin, feature: "regions" },
  { title: "Enablement", url: "/enablement", icon: GraduationCap, feature: "enablement" },
  { title: "Our agreement", url: "/agreement", icon: FileSignature, feature: "agreement" },
  { title: "Team", url: "/team", icon: Users, feature: "team" },
  { title: "Help", url: "/help", icon: HelpCircle, feature: "help" },
];

/**
 * The sidebar items switched on for this deployment. Without the gamified Home, the partner's
 * regional hub is their home: it becomes the first item and is called "Home".
 */
export function visibleNavItems(features: Set<Feature> = FEATURES): NavItem[] {
  const items = NAV_ITEMS.filter((i) => features.has(i.feature));
  if (features.has("home")) return items;
  const hub = items.find((i) => i.url === "/regions");
  if (!hub) return items;
  return [{ ...hub, title: "Home", icon: Home }, ...items.filter((i) => i !== hub)];
}

/** True when `item` is the page the partner is on. External items never are. */
export function isNavItemActive(path: string, item: NavItem) {
  if (item.external) return false;
  return path === item.url || path.startsWith(`${item.url}/`);
}
