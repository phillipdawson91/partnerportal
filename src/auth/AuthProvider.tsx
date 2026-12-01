import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { IPublicClientApplication } from "@azure/msal-browser";
import { USE_MOCKS, portalApi, session } from "@/services/portalApi";
import type { Impersonation, Me } from "@/types/portal";

type Status = "loading" | "signedOut" | "signedIn";
interface AuthCtx {
  status: Status; me: Me | null; error: string | null;
  signIn: (opts?: { demoStaff?: boolean; demoNewcomer?: boolean }) => Promise<void>; signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  impersonation: Impersonation | null; setImpersonation: (i: Impersonation | null) => void;
}
const Ctx = createContext<AuthCtx | null>(null);
export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
};

const MOCK_KEY = "yavrio-demo-session";
type MockKind = "partner" | "staff" | "newcomer";
const MOCK_USERS: Record<MockKind, Me> = {
  partner: { id: "u-1", name: "Emma Hughes", email: "emma.hughes@northwind-dynamics.co.uk", role: "partner_admin", partnerId: "p-northwind", access: "active" },
  staff: { id: "s-1", name: "Alex Morgan", email: "alex.morgan@yavrio.com", role: "yavrio_staff", partnerId: null, access: "active" },
  // A Microsoft partner whose firm is not linked yet: shows the Request access flow.
  newcomer: { id: "u-9", name: "Sam Patel", email: "sam.patel@contoso-consulting.com", role: "partner_member", partnerId: null, access: "none" },
};
const SCOPES = [import.meta.env.VITE_API_SCOPE ?? "User.Read"];

async function createMsal(): Promise<IPublicClientApplication> {
  const { PublicClientApplication } = await import("@azure/msal-browser");
  const tenant = import.meta.env.VITE_AZURE_TENANT ?? "organizations";
  const app = new PublicClientApplication({
    auth: {
      clientId: import.meta.env.VITE_AZURE_CLIENT_ID ?? "",
      authority: `https://login.microsoftonline.com/${tenant}`,
      redirectUri: window.location.origin,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await app.initialize();
  await app.handleRedirectPromise();
  return app;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [me, setMeState] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [impersonation, setImp] = useState<Impersonation | null>(null);
  const msal = useRef<IPublicClientApplication | null>(null);

  const applyMe = useCallback((m: Me | null) => {
    session.setMe(m); setMeState(m); setImp(null); setStatus(m ? "signedIn" : "signedOut");
  }, []);

  useEffect(() => {
    if (USE_MOCKS) {
      const saved = sessionStorage.getItem(MOCK_KEY) as MockKind | null;
      applyMe(saved && MOCK_USERS[saved] ? MOCK_USERS[saved] : null);
      return;
    }
    createMsal().then(async (app) => {
      msal.current = app;
      session.setTokenProvider(async () => {
        const account = app.getAllAccounts()[0];
        if (!account) return null;
        const r = await app.acquireTokenSilent({ account, scopes: SCOPES });
        return r.accessToken;
      });
      if (app.getAllAccounts()[0]) applyMe(await portalApi.getMe());
      else applyMe(null);
    }).catch(() => { setError("We could not start Microsoft sign-in."); setStatus("signedOut"); });
  }, [applyMe]);

  const signIn = useCallback(async (opts?: { demoStaff?: boolean; demoNewcomer?: boolean }) => {
    setError(null);
    if (USE_MOCKS) {
      const kind: MockKind = opts?.demoStaff ? "staff" : opts?.demoNewcomer ? "newcomer" : "partner";
      sessionStorage.setItem(MOCK_KEY, kind);
      applyMe(MOCK_USERS[kind]);
      return;
    }
    try {
      const app = msal.current ?? (msal.current = await createMsal());
      await app.loginPopup({ scopes: SCOPES, prompt: "select_account" });
      applyMe(await portalApi.getMe());
    } catch {
      setError("Sign-in did not complete. Please try again.");
    }
  }, [applyMe]);

  const signOut = useCallback(async () => {
    await qc.cancelQueries(); qc.clear();
    if (USE_MOCKS) sessionStorage.removeItem(MOCK_KEY);
    else await msal.current?.logoutPopup().catch(() => undefined);
    applyMe(null);
  }, [applyMe, qc]);

  const setImpersonation = useCallback((i: Impersonation | null) => {
    session.setImpersonation(i); setImp(i); qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "admin" });
  }, [qc]);

  /** Re-read who we are, e.g. after an access request changes the user's access state. */
  const refreshMe = useCallback(async () => {
    const m = await portalApi.getMe();
    session.setMe(m); setMeState(m);
  }, []);

  return <Ctx.Provider value={{ status, me, error, signIn, signOut, refreshMe, impersonation, setImpersonation }}>{children}</Ctx.Provider>;
}
