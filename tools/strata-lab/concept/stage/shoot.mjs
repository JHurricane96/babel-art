// Draw a stage scene (README.md) to a PNG.
//
//   node tools/strata-lab/concept/stage/shoot.mjs SCENE.ts OUT.png [--w=1600] [--h=1040] [--final] [--view=NAME] [--look=clean|ink|paint|pixel]
//
// SCENE.ts has a Stage as its default export, or a function from a view's name to one. --final draws at twice the size and brings it down (smoother; slower).
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GL_ARGS } from "../../vista/harness/lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  flag = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d),
  [scene, out] = args.filter((a) => !a.startsWith("--")),
  w = flag("w", 1600),
  h = flag("h", 1040),
  ss = args.includes("--final") ? 2 : 1,
  view = args.find((a) => a.startsWith("--view="))?.slice(7) ?? "",
  look = args.find((a) => a.startsWith("--look="))?.slice(7) ?? "clean";
if (!scene || !out) throw new Error("shoot.mjs SCENE.ts OUT.png [--w=] [--h=] [--final]");
const t0 = Date.now(),
  entry = `import { renderStage } from ${JSON.stringify(join(HERE, "stage.ts"))}; import s from ${JSON.stringify(resolve(scene))}; window.shoot = (w, h, ss) => renderStage(typeof s === "function" ? s(${JSON.stringify(view)}) : s, w, h, ss, ${JSON.stringify(look)});`,
  js = (await build({ stdin: { contents: entry, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  dir = mkdtempSync(join(tmpdir(), "stage-")),
  html = join(dir, "page.html");
writeFileSync(html, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c"></canvas><script>${js}</script>`);
const { chromium } = createRequire(import.meta.url)("playwright"),
  browser = await chromium.launch({ args: GL_ARGS });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text().slice(0, 1500)));
  await page.goto(`file://${html}`);
  const r = await page.evaluate(([w, h, ss]) => window.shoot(w, h, ss), [w, h, ss]);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64"));
  for (const [t, n] of Object.entries(r.shows)) console.log(`  ${t}: ${n ? `${n} px showing` : "NOT SHOWING (out of the frame, or hidden)"}`);
  console.log(`${out}: ${w}x${h}, ${(r.tris / 1e6).toFixed(2)}M triangles; build ${(r.ms.build / 1000).toFixed(1)} s, draw ${(r.ms.draw / 1000).toFixed(1)} s; ${((Date.now() - t0) / 1000).toFixed(0)} s in all`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
