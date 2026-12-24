// The first land after a jump (rough.ts) against the true one: is it exact round the place, how far out is it elsewhere, and what does either cost, by the worker's own jobs?
//   node rough.mjs [--seed=YYYYMMDD] [--at=12.4: km of the day] [--r=512,2048: how far the fine and the middle grid are exact (m)] [--every=4,4] [--world=FILE]
import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
const here = dirname(fileURLToPath(import.meta.url)),
  opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  nums = (k, d) => opt(k, d).split(",").map(Number),
  code = (await build({ entryPoints: [resolve(here, "worker.ts")], bundle: true, format: "iife", target: "es2022", minify: true, write: false, logLevel: "error" })).outputFiles[0].text,
  self = { postMessage: (m) => m.progress === undefined && (self.said = m) },
  ask = (m) => { self.onmessage({ data: m }); if (self.said.error) throw new Error(self.said.error); return self.said; },
  kept = opt("world", "");
new Function("self", code)(self);
const L = kept && existsSync(kept) ? deserialize(readFileSync(kept)) : ask({ type: "world", seed: Number(opt("seed", 20261224)), n: 512, regions: true }).land;
if (kept && !existsSync(kept)) writeFileSync(kept, serialize(L));
ask({ type: "land", data: L });
const { coarse, coarseAt } = ask({ type: "places", land: L, km: 40 }),
  bad = [];
for (const km of nums("at", "2,12.4,30")) {
  const s = km * 1000, i = Math.max(1, coarseAt.findIndex((a) => a > s)), u = (s - coarseAt[i - 1]) / (coarseAt[i] - coarseAt[i - 1]),
    [x, z] = [0, 1].map((e) => coarse[i - 1][e] + (coarse[i][e] - coarse[i - 1][e]) * u);
  for (const [gi, cell] of [[0, 2], [1, 16]]) {
    const n = 2048, whole = cell * 64, at = (v) => Math.floor((v - (n * cell) / 2) / whole) * whole, spec = { x0: at(x), z0: at(z), cell, n },
      r = nums("r", "512,2048")[gi], every = nums("every", "4,4")[gi], rough = { x, z, r, every }, ms = [0, 0], stand = [0, 0], off = [];
    let wrong = 0, inside = 0, kinds = 0, out = 0, lost = 0;
    for (let r0 = 0; r0 < n; r0 += 128) {
      // (of the true land every fourth band is enough to compare; its time is taken by that)
      const some = (r0 / 128) % 4 === 0 || Math.abs(r0 + 64 - n / 2) < 200, job = { type: "band", gi, r0, r1: r0 + 128, spec, way: [[x, z], [x + 40, z + 20]] };
      let t = performance.now();
      const a = ask({ ...job, rough }).band;
      ms[0] += performance.now() - t;
      if (!some) continue;
      t = performance.now();
      const b = ask(job).band;
      ms[1] += performance.now() - t; stand[1]++;
      for (let q = 0; q < 128; q++) for (let c = 0; c < n; c++) {
        const k = q * n + c, dx = Math.abs(spec.x0 + c * cell - x), dz = Math.abs(spec.z0 + (r0 + q) * cell - z);
        if (Math.max(dx, dz) < r - cell) { inside++; if (a.h[k] !== b.h[k] || a.kind[k * 2] !== b.kind[k * 2] || a.kind[k * 2 + 1] !== b.kind[k * 2 + 1] || [0, 1, 2, 3].some((e) => a.nrm[k * 4 + e] !== b.nrm[k * 4 + e])) wrong++; }
        else { out++; if ((k & 7) === 0) off.push(Math.abs(a.h[k] - b.h[k])); if (a.kind[k * 2] !== b.kind[k * 2] || a.kind[k * 2 + 1] !== b.kind[k * 2 + 1]) kinds++; }
      }
      // what stands within the exact part must be all there, and nothing else
      const near = (T) => { const o = new Set(); for (let j = 0; T && j < T.length; j += 6) if (Math.abs(T[j] - x) < Math.min(r, 700) - 5 && Math.abs(T[j + 2] - z) < Math.min(r, 700) - 5) o.add(`${T[j]} ${T[j + 1]} ${T[j + 2]} ${T[j + 4]}`); return o; };
      for (const w of ["trees", "low"]) { const A = near(a[w]), B = near(b[w]); stand[0] += B.size; for (const v of B) if (!A.has(v)) lost++; for (const v of A) if (!B.has(v)) lost++; }
    }
    off.sort((p, q) => p - q);
    const full = (ms[1] / stand[1]) * (n / 128), ok = !wrong && !lost;
    if (!ok) bad.push(km);
    console.log(`${ok ? "ok  " : "BAD "} ${km} km, ${cell} m: ${(ms[0] / 1000).toFixed(2)} s of work where it is ${(full / 1000).toFixed(2)}; exact within ${r} m (${wrong} of ${inside} points differ, ${lost} of ${stand[0]} things); further off out by ${off[off.length >> 1].toFixed(2)} m, one in a hundred by ${off[Math.floor(off.length * 0.99)].toFixed(1)}; another ground at ${((100 * kinds) / out).toFixed(1)}%`);
  }
}
process.exit(bad.length ? 1 : 0);
