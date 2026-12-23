// How fast a scene draws live, in each style, at one screen's pixels and at four:
//   VISTA_GL=egl node live.mjs SCENE.ts [--looks=clean,ink,paint] [--scale=1] [--smear=0] [--deform=0] [--ms=700] [--view=NAME] [--drop=0,3]   (without the 1st and 4th thing of the scene's `flows`: what one costs)
// Each frame is drawn anew, shadows too, at one sample a pixel (films take four). Prints the time of a
// frame, and what is saved by leaving out the style, the shadows, or the shade and shafts of light.
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  scene = args.find((a) => !a.startsWith("--")),
  scale = Number(opt("scale", 1)),
  dir = mkdtempSync(join(tmpdir(), "live-")),
  js = (await build({ stdin: { contents: `import { openLive } from ${JSON.stringify(join(HERE, "stage.ts"))}; import { AIR } from ${JSON.stringify(join(HERE, "wind.ts"))}; import s from ${JSON.stringify(resolve(scene))}; AIR.deform.value = ${Number(opt("deform", 0))}; const got = typeof s === "function" ? s(${JSON.stringify(opt("view", ""))}) : s, drop = ${JSON.stringify(opt("drop", "").split(",").filter(Boolean).map(Number))}, all = got.flows; if (drop.length && all) got.flows = (c) => all.call(got, c).filter((_, i) => !drop.includes(i)); window.live = openLive(got, location.hash.slice(1), 0.75, ${Number(opt("smear", 0))});`, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text;
writeFileSync(join(dir, "page.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="c"></canvas><script>${js}</script>`);
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
try {
  for (const look of opt("looks", "clean,ink,paint").split(",")) {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.error("page error:", e.message));
    await page.goto(`file://${join(dir, "page.html")}#${look}`, { timeout: 180000 });
    const i = await page.evaluate(() => ({ gpu: live.gpu, tris: live.tris }));
    console.log(`${look}: ${(i.tris / 1e6).toFixed(2)}M triangles, on ${i.gpu}`);
    for (const [w, h] of [[1920, 1080], [2560, 1440], [3840, 2160]]) {
      const m = await page.evaluate(([w, h, ms]) => live.time(w, h, ms), [Math.round(w * scale), Math.round(h * scale), Number(opt("ms", 700))]),
        f = (x) => x.toFixed(1).padStart(6);
      console.log(`  ${w}x${h}${scale === 1 ? "" : ` at ${scale}`}: ${f(m.all)} ms = ${(1000 / m.all).toFixed(0).padStart(3)} a second; style ${f(m.all - m.style)}, shadows ${f(m.all - m.shadows)}, shade and shafts ${f(m.all - m.air)}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
