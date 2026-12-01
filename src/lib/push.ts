/** Where a message alert should take the person who taps it. */
export function conversationLink(viewer: "partner" | "staff", partnerId: string): string {
  if (viewer === "partner") return "/home?chat=open";
  return `/admin?tab=inbox&partner=${encodeURIComponent(partnerId)}`;
}

/** Alert text: who sent it, from which firm, and a short preview. */
export function alertText(author: string, firm: string, text: string) {
  const preview = text.length > 120 ? `${text.slice(0, 117)}...` : text;
  return { title: `${author}, ${firm}`, body: preview };
}

export type PushState = "unsupported" | "needsInstall" | "denied" | "off" | "on";

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function pushSupport(): PushState {
  if (typeof window === "undefined") return "unsupported";
  const hasApis = "serviceWorker" in navigator && "Notification" in window;
  if (isIos() && !isInstalled()) return "needsInstall";
  if (!hasApis || !("PushManager" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "off";
}

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

export const pushRegistration = () => navigator.serviceWorker.register("/push-sw.js", { scope: "/" });

/** Asks permission, then returns a subscription for Azure to send to (null when no key is configured). */
export async function enablePush(publicKey: string | undefined): Promise<PushSubscriptionJSON | null> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(perm === "denied" ? "denied" : "dismissed");
  const reg = await pushRegistration();
  await navigator.serviceWorker.ready;
  if (!publicKey) return null;
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  return sub.toJSON();
}

export async function disablePush(): Promise<string | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  const endpoint = sub?.endpoint ?? null;
  await sub?.unsubscribe();
  return endpoint;
}

export async function currentPushEndpoint(): Promise<string | null> {
  if (!("serviceWorker" in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription())?.endpoint ?? null;
}
