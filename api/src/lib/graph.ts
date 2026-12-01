// Microsoft Graph with the API's own app identity (client credentials).
// Grant it Sites.Selected on the library site (read) and the directory site (write) only.
import { config } from "./config.js";
import { ApiError } from "./http.js";

let cached: { token: string; expires: number } | null = null;

async function appToken(): Promise<string> {
  if (cached && cached.expires - 60_000 > Date.now()) return cached.token;
  const body = new URLSearchParams({
    client_id: config.graphClientId,
    client_secret: config.graphClientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });
  const res = await fetch(`https://login.microsoftonline.com/${config.graphTenantId}/oauth2/v2.0/token`, { method: "POST", body });
  if (!res.ok) throw new ApiError(502, "We could not reach Microsoft right now.");
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, expires: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

export async function graph<T>(path: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
  const url = path.startsWith("https://") ? path : `https://graph.microsoft.com/v1.0${path}`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: {
        authorization: `Bearer ${await appToken()}`,
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(init.prefer ? { prefer: init.prefer } : {}),
        ...init.headers,
      },
    });
    // Graph throttles with 429/503 and Retry-After; back off a couple of times.
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      const wait = Math.min(Number(res.headers.get("retry-after") ?? "2"), 10) * 1000;
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (res.status === 404) throw new ApiError(404, "We could not find that.");
    if (!res.ok) throw new ApiError(502, `Graph ${res.status} for ${path.split("?")[0]}`);
    if (res.status === 204) return undefined as T;
    const type = res.headers.get("content-type") ?? "";
    return (type.includes("json") ? await res.json() : await res.text()) as T;
  }
}

/** Follows @odata.nextLink until done, or until `max` items. */
export async function graphAll<T>(path: string, max = 5000, prefer?: string): Promise<T[]> {
  const out: T[] = [];
  let next: string | undefined = path;
  while (next && out.length < max) {
    const page: { value: T[]; "@odata.nextLink"?: string } = await graph(next, prefer ? { prefer } : {});
    out.push(...page.value);
    next = page["@odata.nextLink"];
  }
  return out;
}

/** Graph path segments must be encoded one by one, keeping the slashes. */
export const encodePath = (p: string) => p.split("/").filter(Boolean).map(encodeURIComponent).join("/");
