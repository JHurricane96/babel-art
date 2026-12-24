// @ts-nocheck (runs in Node, whose types this project does not have)
// Is the land of two versions the same, to the last bit? The page's own worker, without a browser, lays bands along a day's way; what comes out is written down as sums, to be compared (diff) with another version's.
//   npx tsx tools/strata-lab/painted/tester/landsame.ts DAY [metres from one place to the next: 800] > A.txt        (put into the other version's folder and run there again: B.txt)
// Per place: heights, normals, kinds, roads, trees, low things of 512 m by 256 m in steps of 2 m; then of the middle grid (16 m) and of the far one (96 m).
// With `--sketch` it asks its own version instead: do trees, low things and points sketched at first come out as when made in full?
import { createHash } from "node:crypto";
let got: any; globalThis.self = { postMessage: (m) => { if (m.error) throw Error(m.error); got = m; } } as any;
await import("../worker");
const ask = (job) => { got = undefined; (self as any).onmessage({ data: job }); return got; };
const { generateWorld } = await import("../../../../engine/strata/world2d"), { countries } = await import("../regions"), { pointAt } = await import("../../vista/journey");
const seed = Number(process.argv[2]), step = Number(process.argv[3] ?? 800), both = process.argv.includes("--sketch");
const L = countries(generateWorld(seed, { n: 512 })); ask({ type: "land", data: L });
const j = L.route, sum = (a) => (a ? createHash("sha1").update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest("hex").slice(0, 10) + ":" + a.length : "-"), F = ["h", "nrm", "kind", "road", "trees", "low"];
const line = (b) => F.map((f) => `${f} ${sum(b[f])}`).join("  ");
for (let s = 0; s <= 40000; s += step) {
  const [x, z] = pointAt(j.coarse, j.coarseAt, j.from + s), n = 512, spec = { x0: Math.round(x / 2) * 2 - n, z0: Math.round(z / 2) * 2 - n, cell: 2, n }, way = []; for (let d = -900; d <= 900; d += 12) way.push(pointAt(j.coarse, j.coarseAt, j.from + Math.max(0, s + d)));
  const job = { type: "band", gi: 0, r0: 192, r1: 320, spec, way }, b = ask(job).band;
  if (!both) { console.log(`${(s / 1000).toFixed(1)} km  ${line(b)}`); continue; }
  for (const every of [2, 4]) { const q = ask({ ...job, sketch: new Uint8Array(4).fill(every) }).band; const set = (a, w) => { const m = new Set(); for (let i = 0; i < (a?.length ?? 0); i += w) m.add([...a.slice(i, i + w)].join()); return m; }, t0 = set(b.trees, 6), t1 = set(q.trees, 6); let miss = 0, more = 0; for (const t of t0) if (!t1.has(t)) miss++; for (const t of t1) if (!t0.has(t)) more++; console.log(`${(s / 1000).toFixed(1)} km  every ${every}: trees ${t0.size}, not there when sketched ${miss}, there only when sketched ${more}`); }
}
if (!both) for (const [gi, cell, rows, cols] of [[1, 16, 512, 512], [2, 96, 256, 512]]) for (let s = 0; s <= 40000; s += gi === 1 ? 5000 : 20000) { const [x, z] = pointAt(j.coarse, j.coarseAt, j.from + s), spec = { x0: Math.round(x / cell - cols / 2) * cell, z0: Math.round(z / cell - rows / 2) * cell, cell, n: cols }; console.log(`grid ${cell} m, ${s / 1000} km  ${line(ask({ type: "band", gi, r0: 4, r1: rows - 4, spec, way: [] }).band)}`); }
