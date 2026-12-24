// Build the painted page into one self-contained HTML file.
//   node tools/strata-lab/painted/build.mjs OUT.html [--standalone] [--test] [--worlds=DIR]
// (--test: with switches for what is new, for the test page. --standalone: a whole document, to open locally; without it, what an artifact wants. --worlds: there are days' worlds to
// lie beside it, in DIR/worlds, made by worlds.mjs; the page is told which.) LAND_CODE is a hash of the code that makes the land, so that a land that was kept is only used by the code
// that made it.
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { landCode } from "./code.mjs";
const here = dirname(fileURLToPath(import.meta.url)),
  out = resolve(process.argv[2] ?? "painted.html"),
  common = { bundle: true, format: "iife", target: "es2022", minify: true, write: false, legalComments: "none", logLevel: "error" },
  code = await landCode(),
  beside = process.argv.find((a) => a.startsWith("--worlds="))?.slice(9),
  dir = beside && join(resolve(beside), "worlds", code),
  files = dir && existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{8}\.(bin|json)$/.test(f)) : [],
  worlds = { as: files[0]?.split(".")[1] ?? "bin", days: files.map((f) => Number(f.slice(0, 8))).sort() },
  // (which version it is, for whoever is sent a recording of it; + if there is more in it than was committed)
  git = (...a) => { try { return execFileSync("git", a, { cwd: here, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } },
  commit = `${git("rev-parse", "--short", "HEAD")}${git("status", "--porcelain", "--", ".") ? "+" : ""}`,
  worker = await build({ ...common, entryPoints: [resolve(here, "worker.ts")] }),
  main = await build({ ...common, entryPoints: [resolve(here, "main.ts")], define: { WORKER_SOURCE: JSON.stringify(worker.outputFiles[0].text), LAND_CODE: JSON.stringify(code), WORLDS: JSON.stringify(worlds), COMMIT: JSON.stringify(commit), DIAGNOSING: String(process.argv.includes("--diagnose")), TRYING: String(process.argv.includes("--test")) } }),
  script = main.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
let html = readFileSync(resolve(here, "page.html"), "utf8").replace("<!-- SCRIPT -->", () => `<script>${script}</script>`);
if (process.argv.includes("--diagnose")) html = html.replace("<title>Strata, painted</title>", "<title>Vista diagnostics</title>").replace('aria-label="What is new" hidden><span>New</span>', 'aria-label="Switches to find a fault" hidden><span>Find the fault</span>').replace(/(<meta name="claude:search" content=")/, "$1A diagnostic copy of a painted landscape: the same picture, with switches that turn off one kind of shadow or thing at a time, to find what causes a fault. ");
if (process.argv.includes("--standalone")) html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n${html}\n</body></html>\n`;
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
if (beside && !files.length) console.warn(`no worlds of this code (${code}) in ${beside}: make them with worlds.mjs`);
else if (beside) console.log(`it looks for the worlds of ${worlds.days.length} days beside it, in worlds/${code}`);
