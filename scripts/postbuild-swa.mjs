// After `vite build`: write dist/client/staticwebapp.config.json from the template,
// allowing exactly the inline scripts in the prerendered shell by their sha256 hash.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const html = await readFile("dist/client/index.html", "utf8");
const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  .map((m) => m[1] ?? "")
  .filter((body) => body.length > 0)
  // Browsers turn NUL characters in script text into U+FFFD before hashing (HTML spec), so do the same.
  .map((body) => body.replaceAll("\0", "\uFFFD"))
  .map((body) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
const unique = [...new Set(hashes)];

const template = JSON.parse(await readFile("staticwebapp.config.json", "utf8"));
delete template.$comment;
const key = "Content-Security-Policy";
template.globalHeaders[key] = template.globalHeaders[key].replace("{{SCRIPT_HASHES}}", unique.join(" "));
await writeFile("dist/client/staticwebapp.config.json", `${JSON.stringify(template, null, 2)}\n`);
console.log(`staticwebapp.config.json written with ${unique.length} inline script hash(es).`);
