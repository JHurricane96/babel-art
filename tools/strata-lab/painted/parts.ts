// @ts-nocheck (runs in Node, whose types this project does not have)
// Which regions a day passes through, by arithmetic: how long it stays in each, and a map of the world with the way drawn in it.
//   npx tsx painted/parts.ts 20261223[,20261224,...] [OUT.png]
import { execFileSync } from "node:child_process";
import { BIOMES } from "../../../engine/strata/biomes";
import { generateWorld } from "../../../engine/strata/world2d";
import { planJourney, pointAt, refine } from "../vista/journey";
import { G, biomeAt, ground, landFromWorld, setLand, shaped } from "../vista/land";
import { REGIONS, WARM, countries, regionOf, shapeOf } from "./regions";
import { begin } from "./survey";

const HUES = ["#f0b45a", "#d0502c", "#f6e6e4", "#e0c040", "#1f8a4a", "#a6dc4c", "#30262c", "#8fd0f4", "#e070c0", "#205c38", "#e08a20", "#8a94b4"],
  rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
for (const seed of process.argv[2].split(",").map(Number)) {
  const t0 = Date.now(),
    w = generateWorld(seed, { n: 512 }),
    t1 = Date.now(),
    L = countries(w),
    region = L.region;
  setLand(L);
  shaped(shapeOf(L, region));
  const t2 = Date.now(),
    j = L.route,
    all = j.coarseAt.at(-1),
    from = j.from,
    runs = [];
  for (let s = 0; s < 40000 && from + s < all; s += 100) {
    const [x, z] = pointAt(j.coarse, j.coarseAt, from + s), r = REGIONS[regionOf(biomeAt(x, z))]?.name ?? BIOMES[biomeAt(x, z)].name;
    if (runs.at(-1)?.[0] === r) runs.at(-1)[1] += 0.1; else runs.push([r, 0.1]);
  }
  const long = runs.filter((r) => r[1] > 0.7);
  console.log(`${seed}: world ${t1 - t0} ms, regions ${t2 - t1} ms; journey ${(all / 1000).toFixed(0)} km, the day from ${(from / 1000).toFixed(1)}`);
  console.log("  " + long.map(([n, k]) => `${n} ${k.toFixed(1)}`).join(", ") + ` (${new Set(long.map((r) => r[0])).size} kinds)`);
  // can it be walked? (the first 12 km of it, in full detail)
  let [x, z] = pointAt(j.coarse, j.coarseAt, from), steep = 0, wet = 0, n = 0, t3 = Date.now();
  for (let k = 1; k <= 3; k++) {
    const way = refine({ coarse: j.coarse, coarseAt: j.coarseAt, stops: [] }, x, z, from + k * 4000, 0.45);
    if (!way) { console.log(`  NO WAY to ${k * 4} km`); break; }
    for (let i = 1; i < way.length; i++) { const a = ground(...way[i - 1]), b = ground(...way[i]); n++; if (Math.abs(a - b) / Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]) > 0.5) steep++; if (G.level > b) wet++; }
    [x, z] = way.at(-1);
  }
  console.log(`  walked 12 km in ${Date.now() - t3} ms: steep at ${steep} of ${n} points, in water at ${wet}`);
  // what lies within 4 km of the ice, or of anything else, that has no business there
  const at = new Map(), near = {};
  for (let c = 0; c < 512 * 512; c += 3) if (region[c]) { const k = `${Math.floor((c % 512) / 10)} ${Math.floor(c / 5120)}`; (at.get(k) ?? at.set(k, new Set()).get(k)).add(region[c] - 1); }
  for (const [k, s] of at) { const [x, y] = k.split(" ").map(Number); for (const a of s) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const b of at.get(`${x + dx} ${y + dy}`) ?? []) if (a < b && Math.abs(WARM[a] - WARM[b]) > 3.7) { const n = `${REGIONS[a].name} / ${REGIONS[b].name}`; near[n] = (near[n] ?? 0) + 1; } }
  console.log(`  too near to one another anywhere in the world (within some 2 to 4 km): ${Object.entries(near).map(([n, k]) => `${n} ${k}`).join(", ") || "none"}`);
  const out = process.argv[3];
  if (!out) continue;
  const N = 512, img = Buffer.alloc(N * N * 3);
  for (let c = 0; c < N * N; c++) { const k = L.wet[c] > -1e8 ? [70, 110, 160] : region[c] ? rgb(HUES[region[c] - 1]) : [90, 90, 90], l = 0.75 + 0.5 * Math.max(0, Math.min(1, 0.5 + (L.h[c] - L.h[Math.max(0, c - 1)]) / 60)); for (let q = 0; q < 3; q++) img[c * 3 + q] = Math.min(255, k[q] * l); }
  for (let s = 0; s < all; s += 100) { const [px, pz] = pointAt(j.coarse, j.coarseAt, s), c = Math.floor(N - pz / L.cell) * N + Math.floor(px / L.cell), on = s >= from && s < from + 40000; for (let q = 0; q < 3; q++) img[c * 3 + q] = on ? 255 : [20, 20, 20][q]; }
  execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.frombytes('RGB',(512,512),sys.stdin.buffer.read()).resize((1024,1024),0).save(sys.argv[1])", out.replace(".png", `-${seed}.png`)], { input: img });
}
