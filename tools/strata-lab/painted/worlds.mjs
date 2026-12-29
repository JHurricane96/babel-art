// Make the worlds of the coming days, to lie beside the page: it follows from the date what a day's world is, and to make one takes a visitor's processor 12 s and a phone's longer
// (the owner, 2026-12-23: "loading takes so long"). Those that are there already, made by the same code, are left as they are.
//   node worlds.mjs OUT [--from=YYYYMMDD: yesterday] [--days=16] [--as=bin|json: raw bytes, or the same in base64 within a .json, for a place that serves no others] [--threads=3] [--tidy: take away those of other code]
//   LANDS=new: the trial day, through the new countries (regions.ts, `TRIAL`), in a folder of its own; LANDS=four: without the last of them. The same word before warm.mjs, walk.mjs or build.mjs has them take that day.
// writes OUT/worlds/<hash of the code>/<day>.bin (some 0.4 MB each; 5 s a day with three threads). Then build the page with --worlds=OUT: it asks for no day that is not there.
import { build } from "esbuild";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { deflateRawSync } from "node:zlib";
import { landCode } from "./code.mjs";
const here = dirname(fileURLToPath(import.meta.url)),
  /** Days as the page counts them: 20261223, by the calendar. */
  dayOf = (d) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
if (!isMainThread) {
  // the page's own worker, asked as the page asks it
  const self = { postMessage: (m) => m.progress === undefined && (self.said = m) },
    ask = (msg) => {
      self.onmessage({ data: msg });
      if (self.said.error) throw new Error(self.said.error);
      return self.said;
    };
  new Function("self", workerData)(self);
  parentPort.on("message", (seed) => {
    const land = ask({ type: "world", seed, n: 512, regions: true, trial: ["new", "four", "twelve"].includes(process.env.LANDS) && process.env.LANDS }).land;
    // (as the page does: the views are looked for on the land with its countries' own shapes)
    ask({ type: "land", data: land });
    // (as far as its countries go: the worker ends it there. At 40 km the trial day's bar ended in the middle of the canyon, before the town and the spring, 26 December 2026, and every ordinary day lost its last kilometres, 27 December)
    const { spots, coarse, coarseAt, ends } = ask({ type: "places", land, km: 60 });
    // (and its road, and what is built along that)
    // (all of it, and some way on: what the page finds for itself is neither eased nor built along)
    const total = Math.min(coarseAt[coarseAt.length - 1], Math.ceil(Math.max(spots[spots.length - 1].at + 8000, ends + 3000) / 2500) * 2500);
    let { road } = ask({ type: "road", coarse, coarseAt, places: spots, total });
    const again = () => (road = ask({ type: "road", coarse, coarseAt, places: spots, total }).road);
    // (a way up to a high place in each high country that has one worth it: it is cut into the land, the road goes by it, and it is a place of the day like the others)
    const { climbs } = ask({ type: "climb", road }),
      tops = [];
    if (climbs.length) {
      land.climbs = climbs;
      ask({ type: "land", data: land });
      again();
    }
    // (the canyon's lookout is one too, with no path cut for it)
    if (road.climbs?.length) {
      // (a view that lies beside a climb gives way to the one from its top: whoever began there came to the road beyond it, and never went up)
      road.climbs.forEach((_, nth) => {
        const { spot, from, to } = ask({ type: "top", road, nth });
        for (let i = spots.length - 1; i >= 0; i--) if (spots[i].at > from - 60 && spots[i].at < to + 60) spots.splice(i, 1);
        tops.push(spot);
      });
      spots.push(...tops), spots.sort((a, b) => a.at - b.at), again();
    }
    // (and a gorge across it in the giant forest, with a trunk to go over: it is cut into the land where the road is. The high place is known by its metre of the road, which may be another now)
    const { gorge } = ask({ type: "gorge", road, places: spots });
    if (gorge) {
      land.gorge = gorge;
      ask({ type: "land", data: land });
      again();
      tops.forEach((p, i) => (p.on = road.climbs[i].top));
    }
    // (and a bank under it wherever it goes through the rice: laid along the road as it is by now, which is not looked for again)
    const { dams } = ask({ type: "dams", road });
    if (dams.length) {
      land.dams = dams;
      ask({ type: "land", data: land });
    }
    // (and eased under it wherever it is still too steep to walk)
    const { eased } = ask({ type: "eased", road, places: spots });
    if (eased.length) {
      land.eased = eased;
      ask({ type: "land", data: land });
    }
    const { plots } = ask({ type: "plots", road, places: spots, seed });
    // (and its animals, who live through the whole day once the road is known. As long as the page takes the day to be: main.ts, `dayLong`)
    const long = Math.max(spots[spots.length - 1].at + 2000, ends ?? 0),
      { scenes, life, took } = ask({ type: "wild", land, road, long });
    parentPort.postMessage({ seed, file: deflateRawSync(ask({ type: "pack", day: { land, spots, road, plots, scenes, life, long } }).bytes, { level: 9 }), views: spots.length, scenes: scenes.length, took: took.reduce((a, b) => a + b, 0) });
  });
} else {
  const args = process.argv.slice(2),
    opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
    out = resolve(args.find((a) => !a.startsWith("--")) ?? "."),
    as = opt("as", "bin"),
    from = opt("from", String(dayOf(new Date(Date.now() - 864e5)))),
    first = Date.UTC(Number(from.slice(0, 4)), Number(from.slice(4, 6)) - 1, Number(from.slice(6, 8))),
    code = await landCode(),
    dir = join(out, "worlds", code),
    want = Array.from({ length: Number(opt("days", 16)) }, (_, i) => dayOf(new Date(first + i * 864e5))),
    path = (seed) => join(dir, `${seed}.${as}`),
    t0 = performance.now();
  mkdirSync(dir, { recursive: true });
  const left = want.filter((d) => !existsSync(path(d))),
    source = (await build({ entryPoints: [resolve(here, "wild/worker.ts")], bundle: true, format: "iife", target: "es2022", write: false, logLevel: "error" })).outputFiles[0].text;
  await Promise.all(
    Array.from({ length: Math.min(left.length, Number(opt("threads", Math.max(1, cpus().length - 1)))) }, () => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: source });
      return new Promise((ok, no) => {
        const next = () => (left.length ? w.postMessage(left.shift()) : void w.terminate().then(ok));
        w.on("error", no);
        w.on("message", ({ seed, file, views, scenes, took }) => {
          // (whole or not at all: another may be waiting for it)
          writeFileSync(`${path(seed)}.${process.pid}`, as === "json" ? JSON.stringify(Buffer.from(file).toString("base64")) : file);
          renameSync(`${path(seed)}.${process.pid}`, path(seed));
          console.log(`${seed}: ${(file.length / 1024).toFixed(0)} KB, ${views} views, ${scenes} scenes (${took.toFixed(1)} s for the animals)`);
          next();
        });
        next();
      });
    }),
  );
  const all = readdirSync(dir).map((f) => statSync(join(dir, f)).size);
  console.log(`${dir}: ${all.length} days, ${(all.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  if (args.includes("--tidy")) for (const old of readdirSync(join(out, "worlds"))) if (old !== code && /^[0-9a-f]{16}$/.test(old)) rmSync(join(out, "worlds", old), { recursive: true }), console.log(`${old}, of other code, taken away`);
}
