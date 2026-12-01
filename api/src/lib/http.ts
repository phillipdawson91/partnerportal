import type { HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";

/** An error whose message is safe to show to the user. Anything else becomes a generic 500. */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const json = (body: unknown, status = 200): HttpResponseInit => ({
  status, jsonBody: body, headers: { "cache-control": "no-store" },
});
export const noContent = (): HttpResponseInit => ({ status: 204, headers: { "cache-control": "no-store" } });

/** Wraps a handler: sanitises errors so raw backend detail never reaches the browser. */
export function handler(fn: (req: HttpRequest, ctx: InvocationContext) => Promise<HttpResponseInit>) {
  return async (req: HttpRequest, ctx: InvocationContext): Promise<HttpResponseInit> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status >= 500) ctx.error(e);
        const message = e.status >= 500 ? "Something went wrong." : e.message;
        return { status: e.status, jsonBody: { error: message }, headers: { "cache-control": "no-store" } };
      }
      ctx.error("Unhandled error", e);
      return { status: 500, jsonBody: { error: "Something went wrong." }, headers: { "cache-control": "no-store" } };
    }
  };
}

export async function readJson<T>(req: HttpRequest, maxBytes = 8_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "That is too long.");
  try { return JSON.parse(text || "{}") as T; } catch { throw new ApiError(400, "That request was not valid."); }
}

/** Structured event for Application Insights (who opened what). Never log tokens or file contents. */
export function track(ctx: InvocationContext, event: string, props: Record<string, string | number | boolean | null | undefined>) {
  ctx.log(JSON.stringify({ event, ...props }));
}
