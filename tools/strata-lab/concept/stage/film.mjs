// Film a stage scene (README.md): its walkers walk, its water runs, its leaves blow, its camera goes along `film.camera`.
//
//   node tools/strata-lab/concept/stage/film.mjs SCENE.ts OUT.mp4 [--look=clean|ink|paint] [--w=1280] [--h=720] [--fps=24]
//     [--from=0] [--secs=] [--steady=0.75] [--jobs=] [--draft] [--view=NAME] [--cpu-video]
//
// It prints how much the picture flickers: how far, of 255, each frame differs from the last one once the
// camera's own movement is taken out (as drawn, then steadied). --draft draws at the picture's size, not twice it.
// On a machine with a graphics card: VISTA_GL=gpu, or VISTA_GL=egl where there is no screen; an NVIDIA card
// makes the video too (--cpu-video: it does not).
//
// Each job is a page that films a stretch of its own. Its pixels go straight into an ffmpeg of its own while
// the next frame is drawn, and the stretches are joined at the end.
import { build } from "esbuild";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../../vista/harness/lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)),
  card = !!process.env.VISTA_GL,
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  [scene, out] = args.filter((a) => !a.startsWith("--")),
  look = opt("look", "clean"),
  [w, h, fps, from, steady, jobs] = [["w", 1280], ["h", 720], ["fps", 24], ["from", 0], ["steady", 0.75], ["jobs", card ? Math.max(1, availableParallelism() - 1) : Math.max(2, Math.floor(availableParallelism() / 4))]].map(([k, d]) => Number(opt(k, d))),
  ss = args.includes("--draft") ? 1 : 2;
if (!scene || !out) throw new Error("film.mjs SCENE.ts OUT.mp4 [--look=] [--w=] [--h=] [--fps=] [--secs=]");
const t0 = Date.now(),
  since = () => ((Date.now() - t0) / 1000).toFixed(1),
  entry = `import { openFilm } from ${JSON.stringify(join(HERE, "stage.ts"))}; import s from ${JSON.stringify(resolve(scene))}; window.film = openFilm(typeof s === "function" ? s(${JSON.stringify(opt("view", ""))}) : s, ${w}, ${h}, ${ss}, ${JSON.stringify(look)}, ${steady});`,
  js = (await build({ stdin: { contents: entry, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c"></canvas><script>${js}</script>`,
  dir = mkdtempSync(join(tmpdir(), "film-")),
  nvenc = ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", "19", "-b:v", "0"],
  video = card && !args.includes("--cpu-video") && spawnSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "color=s=256x256", "-frames:v", "5", ...nvenc, "-f", "null", "-"]).status === 0 ? nvenc : ["-c:v", "libx264", "-preset", card ? "medium" : "slow", "-crf", "17"],
  mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length),
  reels = [];
/** An ffmpeg that takes frames in any order and films them in the right one. */
function reel(j, first) {
  const file = join(dir, `${j}.mp4`),
    p = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-framerate", String(fps), "-i", "-", "-vf", "vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", ...video, "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", file], { stdio: ["pipe", "inherit", "inherit"] }),
    early = new Map(),
    ended = new Promise((ok, no) => p.on("error", no).on("close", (c) => (c ? no(new Error(`ffmpeg ended with ${c}`)) : ok())));
  let next = first;
  ended.catch(() => {});
  p.stdin.on("error", () => {});
  return (reels[j] = {
    file,
    put(i, px) {
      early.set(i, px);
      let room = true;
      for (; early.has(next); next++) (room = p.stdin.write(early.get(next))), early.delete(next);
      return room ? null : Promise.race([new Promise((r) => p.stdin.once("drain", r)), ended]);
    },
    end: () => (p.stdin.end(), ended),
  });
}
const server = createServer(async (q, r) => {
  if (q.method !== "POST") return r.setHeader("content-type", "text/html").end(html);
  const parts = [];
  for await (const c of q) parts.push(c);
  const [, j, i] = q.url.split("/").map(Number);
  try {
    await reels[j].put(i, Buffer.concat(parts));
    r.end();
  } catch (e) {
    r.writeHead(500).end(e.message);
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`,
  { chromium } = createRequire(import.meta.url)("playwright"),
  browser = await chromium.launch(LAUNCH);
try {
  const flick = [],
    ms = { set: 0, draw: 0, wait: 0 };
  let n = 0,
    info,
    built = 0;
  // Each job but the first starts four frames early, so that its steadying has settled.
  await Promise.all(
    Array.from({ length: jobs }, async (_, j) => {
      const page = await browser.newPage();
      page.setDefaultTimeout(0);
      page.on("pageerror", (e) => console.error("page error:", e.message));
      page.on("console", (m) => m.type() === "error" && console.error("console:", m.text().slice(0, 1500)));
      await page.goto(url, { timeout: 180000 });
      info = await page.evaluate(() => ({ gpu: film.gpu, tris: film.tris, secs: film.secs, ms: film.ms }));
      built = since();
      n = Math.round(Number(opt("secs", info.secs)) * fps);
      const a = Math.round((j * n) / jobs),
        b = Math.round(((j + 1) * n) / jobs);
      if (a === b) return;
      const film = reel(j, a),
        got = await page.evaluate((x) => film.run(...x), [a, b, j ? Math.min(4, a) : 0, fps, from, `/${j}/`]);
      await page.close();
      await film.end();
      flick.push(...got.flicker);
      for (const k in ms) ms[k] += got.ms[k];
    }),
  );
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const made = reels.filter(Boolean).map((r) => r.file);
  if (made.length === 1) copyFileSync(made[0], resolve(out));
  else {
    writeFileSync(join(dir, "list.txt"), made.map((f) => `file '${f}'\n`).join(""));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-c", "copy", "-movflags", "+faststart", resolve(out)]);
  }
  console.log(`${out}: ${look}, ${w}x${h}, ${n} frames at ${fps}/s, ${(info.tris / 1e6).toFixed(2)}M triangles, on ${info.gpu}`);
  console.log(`  flicker ${mean(flick.map((f) => f[0])).toFixed(2)} as drawn, ${mean(flick.map((f) => f[1])).toFixed(2)} steadied; ${jobs} jobs, video by ${video[1]}`);
  console.log(`  ready to film after ${built} s; in a job, a frame: ${Object.entries(ms).map(([k, v]) => `${k} ${(v / n / 1000).toFixed(3)}`).join(", ")} s; ${since()} s in all`);
} finally {
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true });
}
