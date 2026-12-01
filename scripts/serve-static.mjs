// Local stand-in for Azure Static Web Apps: serves dist/client and falls back to
// index.html for app routes, like the navigationFallback in staticwebapp.config.json.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "dist/client");
const port = Number(process.env.PORT ?? 4280);
// Apply the same global headers (CSP etc.) Azure will send, so problems show up locally.
const swa = JSON.parse(await readFile(join(root, "staticwebapp.config.json"), "utf8").catch(() => "{}"));
const globalHeaders = swa.globalHeaders ?? {};
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".txt": "text/plain" };

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) { res.writeHead(400).end(); return; }
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); }
  catch { file = extname(url.pathname) ? "" : join(root, "index.html"); }
  if (!file) { res.writeHead(404).end("Not found"); return; }
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404).end("Not found"); return; }
  res.writeHead(200, { ...globalHeaders, "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
}).listen(port, () => console.log(`Serving dist/client on http://localhost:${port}`));
