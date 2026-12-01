import { Navigate, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/portal/Logo";
import { useAuth } from "@/auth/AuthProvider";
import { USE_MOCKS } from "@/services/portalApi";
import { isOn, landingPath } from "@/config/features";
import { RequestAccess } from "@/components/portal/RequestAccess";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in | Yavrio Partner Portal" },
      { name: "description", content: "Sign in with your work Microsoft account to refer customers and track your earnings." },
      { property: "og:title", content: "Yavrio Partner Portal" },
      { property: "og:description", content: "Sign in with your work Microsoft account to refer customers and track your earnings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignIn,
});

function MicrosoftMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden>
      <rect x="1" y="1" width="9" height="9" fill="#f25022" /><rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" /><rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

function SignIn() {
  const { status, signIn, error, me } = useAuth();
  if (status === "signedIn" && me?.role !== "yavrio_staff" && !me?.partnerId) return <RequestAccess />;
  if (status === "signedIn") return <Navigate to={landingPath(me?.role === "yavrio_staff")} replace />;
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-charcoal p-10 text-sidebar-foreground md:flex">
        <Logo variant="light" className="h-9 w-auto self-start" />
        <div>
          <h2 className="text-3xl font-bold leading-tight">Banking and payments, inside Dynamics.</h2>
          <p className="mt-3 max-w-md text-sidebar-foreground/80">{isOn("earnings")
            ? "Refer your customers. Track every deal. See what you earn."
            : "Decks, demos, pricing and training for Microsoft partners. Always the latest version."}</p>
        </div>
        <p className="text-xs text-sidebar-foreground/60">For Yavrio partners and staff.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm">
          <Logo className="mb-6 h-8 w-auto md:hidden" />
          <h1 className="text-2xl font-bold">Partner Portal</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in with your work Microsoft account.</p>
          <Button className="mt-6 h-11 w-full" disabled={status === "loading"} onClick={() => void signIn()}>
            <span className="rounded-sm bg-card p-0.5"><MicrosoftMark /></span> Sign in with Microsoft
          </Button>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          {USE_MOCKS && (
            <button type="button" className="mt-4 w-full text-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              onClick={() => void signIn({ demoStaff: true })}>
              Demo only: sign in as Yavrio staff
            </button>
          )}
          {USE_MOCKS && (
            <button type="button" className="mt-2 w-full text-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              onClick={() => void signIn({ demoNewcomer: true })}>
              Demo only: sign in from a firm that is not linked yet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
