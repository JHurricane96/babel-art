// Film a stage scene (README.md): its walkers walk, its water runs, its leaves blow, its camera goes along `film.camera`.
//
//   node tools/strata-lab/concept/stage/film.mjs SCENE.ts OUT.mp4 [--look=clean|ink|paint] [--w=1280] [--h=720] [--fps=24]
//     [--from=0] [--secs=] [--steady=0.75] [--smear=] [--deform=] [--jobs=] [--draft] [--view=NAME] [--cpu-video] [--lead=0.8] [--crf=17]
//
// Painted, the two below are on unless told otherwise (--deform=0.85 --smear=1: the owner's choice, 2026-12-22): pulled out of
// shape, and only the pulled ends wet.
// --deform=1 or 2: what runs is itself pulled out of shape by its speed, and leaves nothing behind (flow.ts, PULLED).
// --smear=1 or 2, for the painted look: what runs or streams (flow.ts) leaves wet paint behind it, a little or a lot.
// --lead: with wet paint each job first draws what went before its stretch and throws it away: so many seconds of the scene's own time (more frames
// where it is in slow motion). After 0.8 s 8% of the paint from before is left; 0.4 is hard to see even in slow motion, and cheaper for many jobs.
// --crf: how finely the video is kept, lower is finer (17; 19 where the card makes it). About 6 for pieces that are to be encoded once more as one film:
// pieces encoded each by itself and joined as they are show a small step at every join.
// It prints how much the picture flickers: how far, of 255, each frame differs from the last one once the
// camera's own movement is taken out (as drawn, then steadied). --draft draws at the picture's size, not twice it.
// On a machine with a graphics card: VISTA_GL=gpu, or VISTA_GL=egl where there is no screen; an NVIDIA card
// makes the video too (--cpu-video: it does not).
//
// Each job is a browser that films a stretch of its own. Its pixels go straight into an ffmpeg of its own while
// the next frame is drawn, and the stretches are joined at the end. The browsers are started without Playwright,
// which keeps a copy of all that a page sends: with it, handing over a frame took fourteen times as long.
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
  [w, h, fps, from, steady, smear, deform, jobs] = [["w", 1280], ["h", 720], ["fps", 24], ["from", 0], ["steady", 0.75], ["smear", look === "paint" ? 1 : 0], ["deform", look === "paint" ? 0.85 : 0], ["jobs", card ? Math.max(1, availableParallelism() - 1) : Math.max(2, Math.floor(availableParallelism() / 4))]].map(([k, d]) => Number(opt(k, d))),
  lead = Number(opt("lead", 0.8)),
  ss = args.includes("--draft") ? 1 : 2;
if (!scene || !out) throw new Error("film.mjs SCENE.ts OUT.mp4 [--look=] [--w=] [--h=] [--fps=] [--secs=]");
const t0 = Date.now(),
  since = () => ((Date.now() - t0) / 1000).toFixed(1),
  entry = `import { openFilm } from ${JSON.stringify(join(HERE, "stage.ts"))}; import { AIR } from ${JSON.stringify(join(HERE, "wind.ts"))}; import s from ${JSON.stringify(resolve(scene))}; AIR.deform.value = ${deform}; window.film = openFilm(typeof s === "function" ? s(${JSON.stringify(opt("view", ""))}) : s, ${w}, ${h}, ${ss}, ${JSON.stringify(look)}, ${steady}, ${smear});`,
  js = (await build({ stdin: { contents: entry, resolveDir: HERE, loader: "ts" }, bundle: true, format: "iife", write: false, target: "es2022", logLevel: "error" })).outputFiles[0].text,
  html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c"></canvas><script>
    const tell = (to, x) => fetch(location.pathname + to, { method: "POST", body: typeof x === "string" ? x : JSON.stringify(x) });
    addEventListener("error", (e) => tell("failed", e.message)), addEventListener("unhandledrejection", (e) => tell("failed", String(e.reason?.stack ?? e.reason)));
    console.error = (...a) => tell("failed", a.join(" ").slice(0, 1500));</script>
    <script>${js}</script><script type="module">
    const plan = await (await tell("ready", { gpu: film.gpu, tris: film.tris, secs: film.secs })).json();
    if (plan) await tell("done", await film.run(...plan, location.pathname));</script>`,
  dir = mkdtempSync(join(tmpdir(), "film-")),
  nvenc = ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", opt("crf", "19"), "-b:v", "0"],
  video = card && !args.includes("--cpu-video") && spawnSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "color=s=256x256", "-frames:v", "5", ...nvenc, "-f", "null", "-"]).status === 0 ? nvenc : ["-c:v", "libx264", "-preset", card ? "medium" : "slow", "-crf", opt("crf", "17")],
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
const flick = [],
  ms = { set: 0, draw: 0, wait: 0 },
  over = Array.from({ length: jobs }, () => Promise.withResolvers());
let n = 0,
  info,
  built = 0;
// What the pages say: /JOB/ready, /JOB/FRAME (its pixels), /JOB/done, /JOB/failed.
const server = createServer(async (q, r) => {
    if (q.method !== "POST") return r.setHeader("content-type", "text/html").end(html);
    const parts = [],
      [, j, what] = q.url.split("/");
    try {
      for await (const c of q) parts.push(c);
      const body = Buffer.concat(parts);
      if (what === "ready") {
        info = JSON.parse(body);
        built = since();
        n = Math.round(Number(opt("secs", info.secs)) * fps);
        const a = Math.round((j * n) / jobs),
          b = Math.round(((+j + 1) * n) / jobs);
        // Each job but the first starts some frames early, until its steadying has settled: the joins would show.
        // (With wet paint every job does: what is on the paper at the start was put there before.)
        if (a === b) over[j].resolve();
        else reel(j, a);
        return r.end(JSON.stringify(a === b ? null : [a, b, smear ? -lead : +j && steady > 0 ? Math.min(a, Math.ceil(Math.log(0.04) / Math.log(steady))) : 0, fps, from]));
      } else if (what === "done") {
        const got = JSON.parse(body);
        flick.push(...got.flicker);
        for (const k in ms) ms[k] += got.ms[k];
        await reels[j].end();
        over[j].resolve();
      } else if (what === "failed") over[j].reject(new Error(`the page: ${body}`));
      else await reels[j].put(+what, body);
      r.end();
    } catch (e) {
      over[j]?.reject(e);
      r.writeHead(500).end();
    }
  }),
  { chromium } = createRequire(import.meta.url)("playwright"),
  still = "--headless --no-sandbox --mute-audio --hide-scrollbars --no-first-run --no-default-browser-check --disable-background-networking --disable-component-update --disable-sync --disable-extensions --disable-breakpad --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-dev-shm-usage --password-store=basic --use-mock-keychain --remote-debugging-port=0".split(" ");
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browsers = over.map((o, j) => {
  const p = spawn(chromium.executablePath(), [...still, ...LAUNCH.args, `--user-data-dir=${join(dir, `browser-${j}`)}`, `http://127.0.0.1:${server.address().port}/${j}/`], { stdio: "ignore", detached: true });
  p.on("error", o.reject).on("close", (c) => o.reject(new Error(`a browser ended early (${c})`)));
  return p;
});
const quit = () => browsers.forEach((p) => { try { process.kill(-p.pid, "SIGKILL"); } catch {} });
process.on("exit", quit);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
try {
  await Promise.all(over.map((o) => o.promise));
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
  quit();
  server.close();
  server.closeAllConnections();
  await new Promise((r) => setTimeout(r, 300));
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
