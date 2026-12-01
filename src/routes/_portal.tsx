import { Navigate, Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/portal/AppSidebar";
import { ImpersonationBanner } from "@/components/portal/ImpersonationBanner";
import { ChatWidget } from "@/components/portal/ChatWidget";
import { ListSkeleton } from "@/components/portal/states";
import { Logo } from "@/components/portal/Logo";
import { useAuth } from "@/auth/AuthProvider";
import { usePortal } from "@/components/portal/usePortal";
import { MobileTabBar } from "@/components/portal/MobileTabBar";
import { featureForPath, isOn, landingPath } from "@/config/features";
import { ResourceOpenerProvider } from "@/components/portal/ResourceCard";
import { GlobalSearch } from "@/components/portal/GlobalSearch";

export const Route = createFileRoute("/_portal")({ ssr: false, component: PortalLayout });

function PortalLayout() {
  const { status, me } = useAuth();
  const { partnerId, isStaff } = usePortal();
  const path = useRouterState({ select: (r) => r.location.pathname });
  if (status === "loading") return <div className="p-8"><ListSkeleton rows={6} /></div>;
  if (status === "signedOut") return <Navigate to="/" replace />;
  // Signed in with Microsoft but the firm is not linked to a partner yet: the sign-in page shows Request access.
  if (!isStaff && !me?.partnerId) return <Navigate to="/" replace />;
  // A page switched off for this deployment (for example Earnings before the CRM API exists).
  const owner = featureForPath(path);
  if (owner && !owner.on) return <Navigate to={landingPath(isStaff)} replace />;
  return (
    <SidebarProvider>
      <ResourceOpenerProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <ImpersonationBanner />
            <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur md:px-5">
              <SidebarTrigger aria-label="Toggle menu" />
              <HeaderLogo />
              <GlobalSearch className="ml-auto" />
            </header>
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:py-8">
              <Outlet />
            </main>
          </div>
        </div>
        <MobileTabBar />
        {partnerId && isOn("chat") && <ChatWidget />}
      </ResourceOpenerProvider>
    </SidebarProvider>
  );
}

/** The sidebar already shows the logo on desktop; repeat it in the header only on phones or when the sidebar is collapsed. */
function HeaderLogo() {
  const { isMobile, state } = useSidebar();
  if (!isMobile && state === "expanded") return null;
  return <Logo className="h-6 w-auto" />;
}
