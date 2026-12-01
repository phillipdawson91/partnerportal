import { Link, useRouterState } from "@tanstack/react-router";
import { ExternalLink, LogOut, Shield } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/auth/AuthProvider";
import { isNavItemActive, visibleNavItems, type NavItem } from "@/config/nav";
import { isOn } from "@/config/features";
import { Logo } from "./Logo";

export function AppSidebar() {
  const { me, signOut } = useAuth();
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  const nav = visibleNavItems();
  const all: NavItem[] = me?.role === "yavrio_staff" && isOn("admin") ? [...nav, { title: "Back office", url: "/admin", icon: Shield, feature: "admin" }] : nav;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        {!collapsed && <Logo variant="light" className="h-7 w-auto self-start" />}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {all.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isNavItemActive(path, item)} tooltip={item.title}
                      className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
                      {item.external
                        ? <a href={item.url} target="_blank" rel="noreferrer" onClick={() => setOpenMobile(false)}>
                          <Icon className="h-4 w-4" aria-hidden />
                          <span>{item.title}</span>
                          {!collapsed && <ExternalLink className="ml-auto h-3 w-3 opacity-60" aria-hidden />}
                        </a>
                        : <Link to={item.url} onClick={() => setOpenMobile(false)}>
                          <Icon className="h-4 w-4" aria-hidden />
                          <span>{item.title}</span>
                        </Link>}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {!collapsed && me && <p className="truncate px-2 text-xs text-sidebar-foreground/70">{me.email}</p>}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => void signOut()} tooltip="Sign out">
              <LogOut className="h-4 w-4" aria-hidden /><span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
