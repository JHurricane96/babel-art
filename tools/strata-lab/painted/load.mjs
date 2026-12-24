// How long does it take to make the day's world and land, and what in it? The worker's own jobs, asked for as the page asks for them (main.ts, `start` and `go`), one after another in
// Node: no browser, so it is quick, can be profiled (node --cpu-prof load.mjs), and tells what the processor does and nothing of the graphics chip.
//   node load.mjs --page [--budget] [--worlds=DIR: as worlds.mjs made them] [--lite] [--again: opened a second time, too] [--seek=3,5: and then on to those places] [--w=640 --h=360] [--as=json]
// serves the page as a visitor gets it, opens it in Chromium and says when each part of getting ready was done, and what the workers worked at; with --budget it fails if a part took longer than it may in our container (4 cores, no graphics chip).
//   node load.mjs [--seed=YYYYMMDD] [--place=N] [--only=world] [--world=PATH: keep the world there, and take it from there]
import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
import { deflateRawSync, inflateRawSync } from "node:zlib";
const here = dirname(fileURLToPath(import.meta.url)),
  opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  seed = Number(opt("seed", 20261223)),
  only = opt("only", ""),
  kept = opt("world", ""),
  source = process.argv.includes("--page") ? "" : (await build({ entryPoints: [resolve(here, "worker.ts")], bundle: true, format: "iife", target: "es2022", write: false, logLevel: "error" })).outputFiles[0].text;
if (process.argv.includes("--page")) await page(), process.exit();
/** One worker, here: what it is asked it answers at once. */
const self = { postMessage: (m) => m.progress === undefined && (self.said = m) },
  spent = {},
  ask = (msg, name = msg.type) => {
    const t = performance.now();
    self.onmessage({ data: msg });
    const o = (spent[name] ??= { n: 0, ms: 0, most: 0 }), d = performance.now() - t;
    o.n++, (o.ms += d), (o.most = Math.max(o.most, d));
    if (self.said.error) throw new Error(self.said.error);
    return self.said;
  },
  size = (o) => (ArrayBuffer.isView(o) ? o.byteLength : Array.isArray(o) ? o.reduce((n, v) => n + size(v), 0) : o && typeof o === "object" ? Object.values(o).reduce((n, v) => n + size(v), 0) : 8);
new Function("self", source)(self);
const said = kept && existsSync(kept) ? deserialize(readFileSync(kept)) : ask({ type: "world", seed, n: 512, regions: true }).land;
if (kept && !existsSync(kept)) writeFileSync(kept, serialize(said));
ask({ type: "land", data: said }, "land to a worker");
const L = said, found = ask({ type: "places", land: L, km: 40 });
// (packed as worlds.mjs packs it: is it the same day that comes out?)
const file = deflateRawSync(ask({ type: "pack", day: { land: L, spots: found.spots } }).bytes, { level: 9 }),
  day = ask({ type: "day", bytes: new Uint8Array(inflateRawSync(file)) }, "a packed day opened"),
  plain = ({ derived, ...o }) => serialize(o),
  same = plain(day.land).equals(plain(L)) && serialize(day.spots).equals(serialize(found.spots)) && serialize(ask({ type: "places", land: day.land, km: 40, spots: day.spots }, "its way").coarse).equals(serialize(found.coarse));
console.log(`${same ? "ok  " : "BAD "} packed: ${(file.length / 1024).toFixed(0)} KB, and ${same ? "the same" : "not the same"} when it is opened`);
const
  p = found.spots[Number(opt("place", found.spots.reduce((a, q, i) => (q.score > found.spots[a].score ? i : a), 0)))];
console.log(`${seed}: ${found.spots.length} places, stood at ${(p.at / 1000).toFixed(1)} km; the world's data ${Object.entries(L).filter(([, v]) => ArrayBuffer.isView(v)).map(([k, v]) => `${k} ${(v.byteLength / 1e6).toFixed(1)}`).join(", ")} MB`);
if (only !== "world") {
  const way = ask({ type: "way", coarse: found.coarse, coarseAt: found.coarseAt, x: p.x, z: p.z, to: p.at + 5000 }).way,
    GRIDS = [{ cell: 2, n: 2048 }, { cell: 16, n: 2048 }, { cell: 96, n: 1024 }],
    S = L.n * L.cell, trees = [], lows = [];
  for (const gi of [2, 1, 0]) {
      const g = GRIDS[gi], span = g.cell * g.n, whole = g.cell * 64, at = (v) => Math.floor(Math.min(S - span, Math.max(0, v - span / 2)) / whole) * whole,
        spec = gi === 2 ? { x0: 0, z0: 0, cell: S / g.n, n: g.n } : { x0: at(p.x), z0: at(p.z), ...g };
      for (let k = 0; k < g.n / 128; k++) {
        const b = ask({ type: "band", gi, r0: k * 128, r1: k * 128 + 128, spec, way: gi ? [] : way?.pts ?? way ?? [] }, `grid of ${Math.round(spec.cell)} m`).band;
        if (b.trees) trees.push(b.trees), lows.push(b.low);
      }
    }
  const kinds = (l) => [...new Set(l.flatMap((T) => Array.from({ length: T.length / 6 }, (_, i) => T[i * 6 + 4])))];
  let bytes = 0;
  for (const [name, l, seeds] of [["shapes of trees", trees, 6], ["shapes of low things", lows, 4]]) for (const kind of kinds(l)) for (let i = 0; i < seeds * 3; i++) bytes += size(ask({ type: "tree", kind, seed: Math.floor(i / 3), lod: i % 3 }, name).tree);
  console.log(`${kinds(trees).length} kinds of tree and ${kinds(lows).length} of low things, ${(bytes / 1e6).toFixed(1)} MB of shapes`);
}
const all = Object.values(spent).reduce((n, o) => n + o.ms, 0);
for (const [k, o] of Object.entries(spent)) console.log(`${(o.ms / 1000).toFixed(2).padStart(7)} s  ${k}: ${o.n}, at most ${(o.most / 1000).toFixed(2)} s each`);
console.log(`${(all / 1000).toFixed(2).padStart(7)} s in all by one thread`);

async function page() {
  const { createServer } = await import("node:http"),
    { execFileSync } = await import("node:child_process"),
    { mkdtempSync, rmSync } = await import("node:fs"),
    { tmpdir } = await import("node:os"),
    { join } = await import("node:path"),
    { createRequire } = await import("node:module"),
    { LAUNCH } = await import("../vista/harness/lib.mjs"),
    dir = mkdtempSync(join(tmpdir(), "load-")),
    worlds = opt("worlds", "");
  execFileSync("node", [join(here, "build.mjs"), join(dir, "p.html"), "--standalone", ...(worlds ? [`--worlds=${worlds}`] : [])], { stdio: ["ignore", "ignore", "inherit"] });
  const asked = [],
    server = createServer((q, a) => {
      const path = decodeURIComponent(q.url.split("?")[0]),
        file = path === "/" ? join(dir, "p.html") : resolve(worlds || dir, `.${path}`);
      if (path !== "/") asked.push(path);
      if (!existsSync(file) || (path !== "/" && !path.startsWith("/worlds/"))) return a.writeHead(404).end();
      a.writeHead(200, { "content-type": path === "/" ? "text/html" : path.endsWith("json") ? "application/json" : "application/octet-stream" }).end(readFileSync(file));
    }).listen(0, "127.0.0.1");
  await new Promise((f) => server.on("listening", f));
  const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
  try {
    const lite = process.argv.includes("--lite"),
      p = await (await browser.newContext({ viewport: { width: Number(opt("w", lite ? 411 : 640)), height: Number(opt("h", lite ? 772 : 360)) }, hasTouch: lite, isMobile: lite })).newPage();
    p.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 400)));
    p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|favicon|404/.test(m.text()) && console.log(m.text().slice(0, 300)));
    const MAY = { world: 1.5, places: 2, land: 11, shapes: 7, ready: 32 };
    let bad = 0;
    for (const time of process.argv.includes("--again") ? ["first", "again"] : ["first"]) {
      await p.goto(`http://127.0.0.1:${server.address().port}/?seed=${seed}&scale=0.35${opt("with", "")}`);
      await p.waitForFunction(() => window.painted?.loaded?.()?.marks || /wrong/.test(document.getElementById("loading").textContent), null, { timeout: 170000, polling: 100 });
      const o = await p.evaluate(() => painted.loaded());
      let was = 0;
      if (process.argv.includes("--budget")) for (const [k, t] of Object.entries(o.marks)) { if (k === "asked") continue; const d = (t - was) / 1000; if (d > (MAY[k] ?? 1e9)) bad++, console.log(`BAD  ${k} took ${d.toFixed(1)} s, ${MAY[k]} allowed`); was = t; }
      was = 0;
      console.log(`${time}: the world from ${o.cameBy}; ${Object.entries(o.marks).sort((a, b) => a[1] - b[1]).map(([k, t]) => { const d = t - was; was = t; return `${k} ${(d / 1000).toFixed(1)}`; }).join(", ")}; ready after ${(o.marks.ready / 1000).toFixed(1)} s (and ${(o.began / 1000).toFixed(1)} before our code began)`);
      if (o.programs) console.log(`  drawing programs: ${o.programs[0]} asked for before the first frame, ${o.programs[1]} in all`);
      if (process.argv.includes("--late")) for (const q of o.late) console.log(`    late: … ${q}`);
      console.log(`  ${o.workers} workers: ${Object.entries(o.jobs).map(([k, [n, ms]]) => `${k} ${n}, ${(ms / 1000).toFixed(1)} s`).join("; ")}`);
      for (const k of opt("seek", "").split(",").filter(Boolean).map(Number)) {
        const g = await p.evaluate(async (k) => { const j = JSON.parse(JSON.stringify(painted.jobs)); await painted.go(k); const w = {}; for (const [q, o] of Object.entries(painted.jobs)) if (o.n > (j[q]?.n ?? 0)) w[q] = [o.n - (j[q]?.n ?? 0), o.work - (j[q]?.work ?? 0)]; return { ...painted.goings().at(-1), what: document.getElementById("place").textContent, w }; }, k);
        console.log(`on to ${g.what}: land ${(g.land / 1000).toFixed(1)} s, shapes ${((g.shapes - g.land) / 1000).toFixed(1)} (of it ${(g.card / 1000).toFixed(1)} putting them on the card), light ${((g.lit - g.shapes) / 1000).toFixed(1)}, first picture ${((g.shown - g.lit) / 1000).toFixed(1)}: ${(g.shown / 1000).toFixed(1)} s in all; ${Object.entries(g.w).map(([q, [n, ms]]) => `${q} ${n}, ${(ms / 1000).toFixed(1)} s`).join("; ")}`);
      }
      if (time === "first" && process.argv.includes("--again")) await p.waitForTimeout(6000);
    }
    if (process.argv.includes("--budget")) console.log(bad ? `BAD  ${bad} parts too long` : "ok   every part within its time");
    process.exitCode = bad ? 1 : 0;
    console.log(`  asked for beside the page: ${asked.join(", ") || "nothing"}`);
  } finally {
    await browser.close();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
