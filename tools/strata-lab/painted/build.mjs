// Build the painted page into one self-contained HTML file.
//   node tools/strata-lab/painted/build.mjs OUT.html [--standalone] [--test]
// (--test: with switches for what is new, for the test page. --standalone: a whole document, to open locally; without it, what an artifact wants.) LAND_CODE is Vista's: a hash of the code that
// makes the land, so that a land saved in the browser is only used by the code that made it.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)),
  out = resolve(process.argv[2] ?? "painted.html"),
  common = { bundle: true, format: "iife", target: "es2022", minify: true, write: false, legalComments: "none", logLevel: "error" },
  land = await build({ ...common, minify: false, minifyWhitespace: true, minifySyntax: true, format: "esm", stdin: { contents: 'export { generateWorld } from "../../../engine/strata/world2d"; export { landFromWorld, setLand } from "../vista/land"; export { countries } from "./regions";', resolveDir: here, loader: "ts" } }),
  code = createHash("sha256").update(land.outputFiles[0].text).digest("hex").slice(0, 16),
  worker = await build({ ...common, entryPoints: [resolve(here, "worker.ts")] }),
  main = await build({ ...common, entryPoints: [resolve(here, "main.ts")], define: { WORKER_SOURCE: JSON.stringify(worker.outputFiles[0].text), LAND_CODE: JSON.stringify(code), TRYING: String(process.argv.includes("--test")) } }),
  script = main.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
let html = readFileSync(resolve(here, "page.html"), "utf8").replace("<!-- SCRIPT -->", () => `<script>${script}</script>`);
if (process.argv.includes("--standalone")) html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n${html}\n</body></html>\n`;
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
