import { useEffect, useState } from "react";
import { Bell, BellOff, Share } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { portalApi, USE_MOCKS } from "@/services/portalApi";
import { currentPushEndpoint, disablePush, enablePush, pushRegistration, pushSupport, type PushState } from "@/lib/push";
import { usePortal } from "./usePortal";

/** Lets the signed-in person get phone alerts when someone messages them. */
export function MessageAlerts({ who }: { who: string }) {
  const { impersonation } = usePortal();
  const [state, setState] = useState<PushState>("unsupported");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = pushSupport();
    if (s !== "off") { setState(s); return; }
    const local = localStorage.getItem("yavrio-alerts") === "on";
    void currentPushEndpoint().then((e) => setState((e || local) && Notification.permission === "granted" ? "on" : "off"));
  }, []);

  // Staff viewing as a partner must not sign this phone up for that partner's alerts.
  if (impersonation || state === "unsupported") return null;

  if (state === "needsInstall") return (
    <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-[13px] text-muted-foreground">
      <Share className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      To get alerts on iPhone, tap Share, then Add to Home Screen, and open the portal from there.
    </p>
  );
  if (state === "denied") return (
    <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-[13px] text-muted-foreground">
      <BellOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      Alerts are blocked. Turn them on for this app in your phone settings.
    </p>
  );

  const turnOn = async () => {
    setBusy(true);
    try {
      const sub = await enablePush(import.meta.env.VITE_PUSH_PUBLIC_KEY);
      if (sub) await portalApi.savePushDevice(sub);
      localStorage.setItem("yavrio-alerts", "on");
      setState("on");
      toast.success(`Alerts on. We will tell you when ${who} messages you.`);
      if (USE_MOCKS) {
        const reg = await pushRegistration();
        await reg.showNotification("Alerts are on", { body: `You will see messages from ${who} here.`, icon: "/icon-192.png", data: { url: "/home" } });
      }
    } catch (e) {
      if ((e as Error).message === "denied") setState("denied");
      else toast.error("Alerts were not turned on. Please try again.");
    } finally { setBusy(false); }
  };
  const turnOff = async () => {
    setBusy(true);
    try {
      const endpoint = await disablePush();
      if (endpoint) await portalApi.removePushDevice(endpoint);
      localStorage.removeItem("yavrio-alerts");
      setState("off");
    } finally { setBusy(false); }
  };

  return state === "on" ? (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3 text-[13px]">
      <span className="flex items-center gap-2"><Bell className="h-4 w-4 text-primary" aria-hidden />Alerts on for this device</span>
      <Button size="sm" variant="ghost" onClick={turnOff} disabled={busy}>Turn off</Button>
    </div>
  ) : (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3 text-[13px]">
      <span>Get an alert on this device when {who} messages you.</span>
      <Button size="sm" onClick={turnOn} disabled={busy}><Bell className="h-4 w-4" aria-hidden />Turn on</Button>
    </div>
  );
}
