// Film a stage scene (README.md): its walkers walk, its water runs, its leaves blow, its camera goes along `film.camera`.
//
//   node tools/strata-lab/concept/stage/film.mjs SCENE.ts OUT.mp4 [--look=clean|ink|paint] [--w=1280] [--h=720] [--fps=24]
//     [--from=0] [--secs=] [--steady=0.75] [--jobs=] [--draft] [--view=NAME]
//
// It prints how much the picture flickers: how far, of 255, each frame differs from the last one once the
// camera's own movement is taken out (as drawn, then steadied). --draft draws at the picture's size, not twice it.
// On a machine with a graphics card: VISTA_GL=gpu, or VISTA_GL=vulkan where there is no screen.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../../vista/harness/lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  [scene, out] = args.filter((a) => !a.startsWith("--")),
  look = opt("look", "clean"),
  [w, h, fps, from, steady, jobs] = [["w", 1280], ["h", 720], ["fps", 24], ["from", 0], ["steady", 0.75], ["jobs", process.env.VISTA_GL ? 1 : Math.max(2, Math.floor(availableParallelism() / 4))]].map(([k, d]) => Number(opt(k, d))),
  ss = args.includes("--draft") ? 1 : 2;
if (!scene || !out) throw new Error("film.mjs SCENE.ts OUT.mp4 [--look=] [--w=] [--h=] [--fps=] [--secs=]");
const t0 = Date.now(),
  entry = `import { openFilm } from ${JSON.stringify(join(HERE, "stage.ts"))}; import s from ${JSON.stringify(resolve(scene))}; window.film = openFilm(typeof s === "function" ? s(${JSON.stringify(opt("view", ""))}) : s, ${w}, ${h}, ${ss}, ${JSON.stringify(look)}, ${steady});`,
  js = (await build({ stdin: { contents: entry, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  dir = mkdtempSync(join(tmpdir(), "film-")),
  html = join(dir, "page.html");
writeFileSync(html, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c"></canvas><script>${js}</script>`);
const { chromium } = createRequire(import.meta.url)("playwright"),
  browser = await chromium.launch(LAUNCH),
  name = (i) => join(dir, `${String(i).padStart(5, "0")}.png`),
  mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
try {
  const flick = [],
    draw = [],
    set = [];
  let n = 0,
    info;
  // Each job films a stretch of its own, and starts four frames early so that its steadying has settled.
  await Promise.all(
    Array.from({ length: jobs }, async (_, j) => {
      const page = await browser.newPage();
      page.on("pageerror", (e) => console.error("page error:", e.message));
      page.on("console", (m) => m.type() === "error" && console.error("console:", m.text().slice(0, 1500)));
      await page.goto(`file://${html}`, { timeout: 180000 });
      info = await page.evaluate(() => ({ gpu: film.gpu, tris: film.tris, secs: film.secs, ms: film.ms }));
      n = Math.round(Number(opt("secs", info.secs)) * fps);
      const a = Math.round((j * n) / jobs),
        b = Math.round(((j + 1) * n) / jobs);
      for (let i = j ? Math.max(0, a - 4) : a; i < b; i++) {
        const f = await page.evaluate((t) => film.frame(t), from + i / fps);
        if (i < a) continue;
        writeFileSync(name(i), Buffer.from(f.png.split(",")[1], "base64"));
        if (i > a || j) flick.push(f.flicker);
        draw.push(f.ms.draw);
        set.push(f.ms.set);
      }
      await page.close();
    }),
  );
  mkdirSync(dirname(resolve(out)), { recursive: true });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(dir, "%05d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", resolve(out)]);
  console.log(`${out}: ${look}, ${w}x${h}, ${n} frames at ${fps}/s, ${(info.tris / 1e6).toFixed(2)}M triangles, on ${info.gpu}`);
  console.log(`  flicker ${mean(flick.map((f) => f[0])).toFixed(2)} as drawn, ${mean(flick.map((f) => f[1])).toFixed(2)} steadied; a frame: ${(mean(set) / 1000).toFixed(2)} s to set, ${(mean(draw) / 1000).toFixed(2)} s to draw; ${((Date.now() - t0) / 1000).toFixed(0)} s in all`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
