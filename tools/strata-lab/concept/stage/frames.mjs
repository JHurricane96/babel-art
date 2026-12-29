// The frames of a movement one after another, small and quickly, to see how it goes without filming it (at.mjs draws single moments).
//   node frames.mjs SCENE.ts DIR FROM [--n=30] [--look=paint] [--w=960] [--h=540] [--smear=1] [--deform=0.85] [--view=NAME] [--before=5] [--fps=30]      writes DIR/000.png ...
// Lay them side by side: ffmpeg -i DIR/%03d.png -vf "crop=W:H:X:Y,tile=10x3" -frames:v 1 strip.png
import { build } from "esbuild";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
  [w, h, smear, deform] = [["w", 960], ["h", 540], ["smear", 1], ["deform", args.includes("--look=paint") || !args.some((a) => a.startsWith("--look=")) ? 0.85 : 0]].map(([k, d]) => Number(opt(k, d))),
  look = opt("look", "paint"),
  S = (f) => JSON.stringify(join(HERE, f)),
  js = (await build({ stdin: { contents: `import { openStage, SETS, skyClear } from ${S("stage.ts")}; import { Styler } from ${S("looks.ts")}; import { AIR } from ${S("wind.ts")}; import s0 from ${JSON.stringify(resolve(scene))}; AIR.deform.value = ${deform};
    const s = SETS[${JSON.stringify(look)}](typeof s0 === "function" ? s0(${JSON.stringify(opt("view", ""))}) : s0), o = openStage(s, document.getElementById("c"), ${w}, ${h}, ${args.includes("--final") ? 2 : 1}, false), p = o.pipe(${w}, ${h});
    const st = skyClear(new Styler(${JSON.stringify(look)}, ${w}, ${h}, ${look === "clean" ? "undefined" : 0.75}, ${smear}));
    window.one = (t, png) => { o.go(t); p.frame(); return st.draw({ renderer: o.renderer, world: o.world, cam: o.cam, mats: o.mats, sky: o.sky, img: p.out.texture, depth: p.depth, W: p.out.width, H: p.out.height }, { png, flicker: false }); };`, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  dir = mkdtempSync(join(tmpdir(), "at-"));
writeFileSync(join(dir, "p.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="c"></canvas><script>${js}</script>`);
const browser = args.includes("--cold") ? await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH) : await warm();
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 900)));
  await page.goto(`file://${join(dir, "p.html")}`, { timeout: 300000 });
  const t0 = Number(times), n = Number(opt("n", 30)), before = smear ? Number(opt("before", 5)) : 1, T = Date.now(); mkdirSync(out, { recursive: true });
  for (let i = -before; i < n; i++) { const r = await page.evaluate(([t, png]) => window.one(t, png), [t0 + i / Number(opt("fps", 30)), i >= 0]); if (i >= 0) writeFileSync(join(out, String(i).padStart(3, "0") + ".png"), Buffer.from(r.split(",")[1], "base64")); if (i === -before) console.log("first after", (Date.now() - T) / 1000, "s"); }
  console.log(n, "frames,", (Date.now() - T) / 1000, "s");
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
