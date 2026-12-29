// Single moments of a scene's film, without filming it all: to look at a composition while working on it.
//   node at.mjs SCENE.ts OUT T1,T2,... [--look=paint] [--w=960] [--h=540] [--smear=0] [--deform=0.85] [--view=NAME] [--final]      writes OUT-T1.png ...
// The browser stays open between runs and draws with Mesa (../../../render-machine/warm.mjs), about twice as fast; --cold starts one of its own, as film.mjs does here (SwiftShader).
// --final draws at twice the size and brings it down: smoother edges, for a picture to show. About 25 s for the first here (no graphics card) and 6 to 12 for each more. With --smear the frames before are drawn
// too, for the paint they leave (30 of them, much slower: do that on the drawing machine; --before=8 is enough for what is quick).
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../../vista/harness/lib.mjs";
import { warm } from "../../../render-machine/warm.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  [scene, out, times] = args.filter((a) => !a.startsWith("--")),
  [w, h, smear, deform] = [["w", 960], ["h", 540], ["smear", 0], ["deform", args.includes("--look=paint") || !args.some((a) => a.startsWith("--look=")) ? 0.85 : 0]].map(([k, d]) => Number(opt(k, d))),
  look = opt("look", "paint"),
  S = (f) => JSON.stringify(join(HERE, f)),
  js = (await build({ stdin: { contents: `import { openStage, SETS, skyClear } from ${S("stage.ts")}; import { Styler } from ${S("looks.ts")}; import { AIR } from ${S("wind.ts")}; import s0 from ${JSON.stringify(resolve(scene))}; AIR.deform.value = ${deform};
    const s = SETS[${JSON.stringify(look)}](typeof s0 === "function" ? s0(${JSON.stringify(opt("view", ""))}) : s0), o = openStage(s, document.getElementById("c"), ${w}, ${h}, ${args.includes("--final") ? 2 : 1}, false), p = o.pipe(${w}, ${h});
    window.at = (t) => { const st = skyClear(new Styler(${JSON.stringify(look)}, ${w}, ${h}, ${look === "clean" ? "undefined" : 0.75}, ${smear})), n = ${smear ? Number(opt("before", 30)) : 2}; let png = "";
      for (let i = n; i >= 0; i--) { o.go(t - i / 30); p.frame(); png = st.draw({ renderer: o.renderer, world: o.world, cam: o.cam, mats: o.mats, sky: o.sky, img: p.out.texture, depth: p.depth, W: p.out.width, H: p.out.height }, { png: i === 0, flicker: false }); }
      return png; };`, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  dir = mkdtempSync(join(tmpdir(), "at-"));
writeFileSync(join(dir, "p.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="c"></canvas><script>${js}</script>`);
const browser = args.includes("--cold") ? await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH) : await warm();
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 900)));
  await page.goto(`file://${join(dir, "p.html")}`, { timeout: 300000 });
  for (const t of times.split(",").map(Number)) {
    writeFileSync(`${out}-${t}.png`, Buffer.from((await page.evaluate((t) => window.at(t), t)).split(",")[1], "base64"));
    console.log(`${out}-${t}.png`);
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
