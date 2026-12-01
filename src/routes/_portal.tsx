import { Navigate, Outlet, createFileRoute } from "@tanstack/react-router";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/portal/AppSidebar";
import { ImpersonationBanner } from "@/components/portal/ImpersonationBanner";
import { ChatWidget } from "@/components/portal/ChatWidget";
import { ListSkeleton } from "@/components/portal/states";
import { Logo } from "@/components/portal/Logo";
import { useAuth } from "@/auth/AuthProvider";
import { usePortal } from "@/components/portal/usePortal";
import { MobileTabBar } from "@/components/portal/MobileTabBar";

export const Route = createFileRoute("/_portal")({ ssr: false, component: PortalLayout });

function PortalLayout() {
  const { status } = useAuth();
  const { partnerId } = usePortal();
  if (status === "loading") return <div className="p-8"><ListSkeleton rows={6} /></div>;
  if (status === "signedOut") return <Navigate to="/" replace />;
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <ImpersonationBanner />
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur">
            <SidebarTrigger aria-label="Toggle menu" />
            <Logo className="h-6 w-auto" />
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:py-8">
            <Outlet />
          </main>
        </div>
      </div>
      <MobileTabBar />
      {partnerId && <ChatWidget />}
    </SidebarProvider>
  );
}
