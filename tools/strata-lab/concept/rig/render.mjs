// Render a concept scene to a PNG (README.md).
//
//   node tools/strata-lab/concept/rig/render.mjs SCENE.json OUT.png [--w=1600] [--h=1040]
//
// Bundles page.ts (three.js, the Atlas, Vista's land rules, the models) with esbuild, opens it in
// headless Chromium (software GL here; VISTA_GL=gpu to use a GPU) and saves the frame.
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GL_ARGS } from "../../vista/harness/lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  flag = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d),
  [sceneFile, outFile] = args.filter((a) => !a.startsWith("--")),
  W = flag("w", 1600),
  H = flag("h", 1040);
if (!sceneFile || !outFile) throw new Error("render.mjs SCENE.json OUT.png [--w=] [--h=]");
const scene = JSON.parse(readFileSync(sceneFile, "utf8"));
const t0 = Date.now();
const js = (await build({ entryPoints: [join(HERE, "page.ts")], bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text;
// (A page of its own for each run, so scenes can be rendered side by side.)
const dir = mkdtempSync(join(tmpdir(), "concept-")),
  html = join(dir, "page.html");
writeFileSync(html, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas><script>${js}</script>`);
const { chromium } = createRequire(import.meta.url)("playwright"),
  browser = await chromium.launch({ args: GL_ARGS }),
  page = await browser.newPage({ viewport: { width: W, height: H } });
page.on("pageerror", (e) => console.error("page error:", e.message));
page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
await page.goto(`file://${html}`);
const r = await page.evaluate(([s, w, h]) => window.rig.render(s, w, h), [scene, W, H]);
await browser.close();
rmSync(dir, { recursive: true });
mkdirSync(dirname(resolve(outFile)), { recursive: true });
writeFileSync(outFile, Buffer.from(r.png.split(",")[1], "base64"));
for (const [g, n] of Object.entries(r.shows)) console.log(`  ${g}: ${n ? `${n} px showing` : "NOT SHOWING (out of the frame, or hidden)"}`);
console.log(`${outFile}: ${W}x${H}, ${r.trees} trees; world ${(r.ms.world / 1000).toFixed(1)} s, land ${(r.ms.land / 1000).toFixed(1)} s, things ${(r.ms.things / 1000).toFixed(1)} s, render ${(r.ms.render / 1000).toFixed(1)} s; ${((Date.now() - t0) / 1000).toFixed(0)} s in all`);
