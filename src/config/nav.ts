import {
  BarChart3, BookOpen, FileSignature, HelpCircle, Home, LineChart, ListChecks,
  Map as MapIcon, Send, Users,
} from "lucide-react";
import type { ComponentType } from "react";
import { BipIcon } from "@/components/portal/Bips";
import { REFER_URL } from "./links";

/** Anything that renders a small line icon: a lucide icon or the Bips mark. */
export type NavIcon = ComponentType<{ className?: string }>;

/** Every in-app page the sidebar can link to. */
export type InternalPath =
  | "/home" | "/journey" | "/referrals" | "/earnings" | "/reports" | "/rewards"
  | "/resources" | "/agreement" | "/team" | "/help" | "/admin";

export type NavItem =
  | { title: string; url: InternalPath; icon: NavIcon; external?: false }
  | { title: string; url: string; icon: NavIcon; external: true };

/**
 * Sidebar order. "Refer a customer" leaves the portal: the referral form lives
 * on yavr.io, so it opens in a new tab and is never shown as the current page.
 */
export const NAV_ITEMS: NavItem[] = [
  { title: "Home", url: "/home", icon: Home },
  { title: "Journey", url: "/journey", icon: MapIcon },
  { title: "Refer a customer", url: REFER_URL, icon: Send, external: true },
  { title: "My referrals", url: "/referrals", icon: ListChecks },
  { title: "Earnings", url: "/earnings", icon: LineChart },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Bip Rewards", url: "/rewards", icon: BipIcon },
  { title: "Resources", url: "/resources", icon: BookOpen },
  { title: "Our agreement", url: "/agreement", icon: FileSignature },
  { title: "Team", url: "/team", icon: Users },
  { title: "Help", url: "/help", icon: HelpCircle },
];

/** True when `item` is the page the partner is on. External items never are. */
export function isNavItemActive(path: string, item: NavItem) {
  if (item.external) return false;
  return path === item.url || path.startsWith(`${item.url}/`);
}
