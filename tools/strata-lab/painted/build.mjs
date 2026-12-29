// Build the painted page into one self-contained HTML file.
//   node tools/strata-lab/painted/build.mjs OUT.html [--standalone | --public] [--test] [--worlds=DIR] [--day=YYYYMMDD] [--alone: without the three travellers]
// (--test: with switches for what is new, for the test page. --standalone: a whole document, to open locally; without it, what an artifact wants. --public: the same for the
// open web, under the name Vista: without the speed test and "Mark a problem", which have nobody to tell there. --worlds: there are days' worlds to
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
  common = { bundle: true, format: "iife", target: "es2022", minify: true, write: false, legalComments: "none", logLevel: "error", loader: { ".bin": "binary" } },
  open = process.argv.includes("--public"),
  // (--day=YYYYMMDD: this day and no other, whenever one comes: for a page on which new countries are tried)
  only = process.argv.find((a) => a.startsWith("--day="))?.slice(6),
  code = await landCode(),
  beside = process.argv.find((a) => a.startsWith("--worlds="))?.slice(9),
  dir = beside && join(resolve(beside), "worlds", code),
  files = dir && existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{8}\.(bin|json)$/.test(f)) : [],
  worlds = { as: files[0]?.split(".")[1] ?? "bin", days: files.map((f) => Number(f.slice(0, 8))).sort() },
  // (which version it is, for whoever is sent a recording of it; + if there is more in it than was committed)
  git = (...a) => { try { return execFileSync("git", a, { cwd: here, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } },
  commit = `${git("rev-parse", "--short", "HEAD")}${git("status", "--porcelain", "--", ".") ? "+" : ""}`,
  worker = await build({ ...common, entryPoints: [resolve(here, "worker.ts")] }),
  // (--trial=FILE: what "Test speed" does instead, trial.ts)
  trial = process.argv.find((a) => a.startsWith("--trial="))?.slice(8),
  main = await build({ ...common, plugins: trial ? [{ name: "trial", setup: (b) => b.onResolve({ filter: /^\.\/trial$/ }, () => ({ path: resolve(trial) })) }] : [], entryPoints: [resolve(here, "main.ts")], define: { WORKER_SOURCE: JSON.stringify(worker.outputFiles[0].text), LAND_CODE: JSON.stringify(code), WORLDS: JSON.stringify(worlds), COMMIT: JSON.stringify(commit), PUBLIC: String(open), DIAGNOSING: String(process.argv.includes("--diagnose")), /* the party of four walks on the trial page, and so in every check of it */ PARTY_HERE: String(!process.argv.includes("--alone")), TRYING: String(process.argv.includes("--test")), ONLY_DAY: String(Number(only ?? 0)) } }),
  script = main.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
let html = readFileSync(resolve(here, "page.html"), "utf8").replace("<!-- SCRIPT -->", () => `<script>${script}</script>`);
if (process.argv.includes("--diagnose")) html = html.replace("<title>Strata, painted</title>", "<title>Vista diagnostics</title>").replace('aria-label="What is new" hidden><span>New</span>', 'aria-label="Switches to find a fault" hidden><span>Find the fault</span>').replace(/(<meta name="claude:search" content=")/, "$1A diagnostic copy of a painted landscape: the same picture, with switches that turn off one kind of shadow or thing at a time, to find what causes a fault. ");
if (only) html = html.replace("<title>Strata, painted</title>", "<title>Vista trial</title>").replace(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Vista trial: a painted landscape to walk through, on which new countries are tried while they are still rough: a misty moor, sea cliffs, a flooded forest and a great canyon, one after another in one day. Press Walk, or pick a place on the bar under the picture.">');
// (three.js is given away under a licence that asks for its notice to go with it)
const three = open && readFileSync(resolve(here, "../../../node_modules/three/LICENSE"), "utf8").trim().replace(/--/g, "- -");
if (open) {
  const icon = "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23e8b35e' d='M0 0h32v32H0z'/%3E%3Cpath fill='%235f7f4a' d='M0 21c6-7 12-7 18-2s10 3 14 0v13H0z'/%3E%3C/svg%3E",
    about = "A painted landscape to walk through: a new world every day, drawn live in your browser, with its weather, animals, villages and light from dawn to dusk.";
  html = html.replace(/<title>.*<\/title>\n/, "").replace(/<meta name="claude:.*">\n/g, "");
  html = `<!doctype html>\n<!-- With three.js:\n${three}\n-->\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Vista</title><meta name="description" content="${about}"><meta property="og:title" content="Vista"><meta property="og:description" content="${about}"><link rel="icon" href="data:image/svg+xml,${icon}"><style>#test, #mark { display: none; }</style></head><body>\n${html}\n</body></html>\n`;
} else if (process.argv.includes("--standalone")) html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n${html}\n</body></html>\n`;
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
if (beside && !files.length) console.warn(`no worlds of this code (${code}) in ${beside}: make them with worlds.mjs`);
else if (beside) console.log(`it looks for the worlds of ${worlds.days.length} days beside it, in worlds/${code}`);
