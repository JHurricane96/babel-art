// A film of a concept stage scene, on the laptop's graphics card (pack.mjs runs it there; it does not run by itself). As ../../strata-lab/concept/stage/film.mjs:
//   film.mjs SCENE.ts OUT.mp4 [--view=NAME] [--secs=] [--from=0] [--w=1920] [--h=1080] [--fps=30] [--look=paint] [--draft] [--steady=0.75] [--smear=1] [--deform=0.85] [--lead=0.8] [--mbps=]
import { build } from "esbuild";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
const args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  [scene, out] = args.filter((a) => !a.startsWith("--")),
  look = opt("look", "paint"),
  num = (k, d) => Number(opt(k, d)),
  [w, h, fps, from, steady, lead] = [num("w", 1920), num("h", 1080), num("fps", 30), num("from", 0), num("steady", 0.75), num("lead", 0.8)],
  [smear, deform] = [num("smear", look === "paint" ? 1 : 0), num("deform", look === "paint" ? 0.85 : 0)],
  STAGE = dirname(dirname(resolve(scene))),
  S = (f) => JSON.stringify(join(STAGE, f)),
  js = (await build({ stdin: { contents: `import { openFilm } from ${S("stage.ts")}; import { AIR } from ${S("wind.ts")}; import s from ${JSON.stringify(resolve(scene))}; AIR.deform.value = ${deform};
    const t = performance.now(); window.film = openFilm(typeof s === "function" ? s(${JSON.stringify(opt("view", ""))}) : s, ${w}, ${h}, ${args.includes("--draft") ? 1 : 2}, ${JSON.stringify(look)}, ${steady}, ${smear}); window.made = performance.now() - t;`, resolveDir: STAGE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  dir = mkdtempSync(join(tmpdir(), "laptop-film-"));
writeFileSync(join(dir, "p.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c" style="width:100%"></canvas><script>${js.replace(/<\/script/gi, "<\\/script")}</script>`);
const t0 = performance.now(),
  browser = await createRequire(import.meta.url)("playwright").chromium.launch(),
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`file://${join(dir, "p.html")}`);
const r = await page.evaluate(
  async ([w, h, fps, from, lead, asked, name, mbps]) => {
    const secs = asked || film.secs,
      n = Math.round(secs * fps),
      video = await desk.film({ w, h, fps, name, secs, mbps }),
      t = performance.now(),
      row = w * 4;
    // film.run posts the pixels of each frame, the bottom row first, to an address with its number at the end
    const was = window.fetch;
    let last = Promise.resolve();
    window.fetch = (to, o) => {
      if (typeof to !== "string" || !to.startsWith("desk-frame:")) return was(to, o);
      return (last = last.then(async () => {
        const px = o.body, up = new Uint8Array(px.length);
        for (let y = 0; y < h; y++) up.set(px.subarray(y * row, (y + 1) * row), (h - 1 - y) * row);
        await video.add(up);
        desk.progress(Number(to.slice(11)) + 1, n);
        return new Response("");
      }));
    };
    const { flicker, ms } = await film.run(0, n, -lead, fps, from, "desk-frame:");
    await last;
    const made = await video.end(), mean = (k) => flicker.reduce((a, f) => a + f[k], 0) / Math.max(1, flicker.length);
    return { gpu: film.gpu, tris: film.tris, n, made, scene: window.made, took: performance.now() - t, codec: video.codec, ms, flicker: [mean(0), mean(1)] };
  },
  [w, h, fps, from, lead, num("secs", 0), basename(out), num("mbps", 0)],
);
console.log(`${basename(out)}: ${look}, ${w}x${h}, ${r.n} frames at ${fps}/s, ${(r.tris / 1e6).toFixed(2)}M triangles, on ${r.gpu}`);
console.log(`  the scene made in ${(r.scene / 1000).toFixed(1)} s; filmed in ${(r.took / 1000).toFixed(1)}: ${(r.took / r.n).toFixed(0)} ms a frame (${Object.entries(r.ms).map(([k, v]) => `${k} ${(v / r.n).toFixed(0)}`).join(", ")}); ${((performance.now() - t0) / 1000).toFixed(1)} s in all`);
console.log(`  flicker ${r.flicker[0].toFixed(2)} as drawn, ${r.flicker[1].toFixed(2)} steadied; video by ${r.codec}, ${(r.made.bytes / 1e6).toFixed(1)} MB`);
