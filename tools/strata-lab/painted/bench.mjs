// What a point of land costs, and whether the land is still the same: bands of the three grids in the middle of every country of a day and at its borders, each timed, with a
// fingerprint of all that comes of them. For work on the speed of `ground` and what it calls: run it in the old tree and the new, and compare the last line.
//   node bench.mjs [--seed=YYYYMMDD] [--root=DIR: another tree of the repository] [--world=FILE: keep the day's world there] [--say: each country]
// (Built as the page's worker is: run from its sources by a loader it was half as slow again, and in other places.)
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  root = resolve(opt("root", resolve(dirname(fileURLToPath(import.meta.url)), "../../.."))),
  kept = opt("world", ""),
  code = (await build({ stdin: { contents: `export { generateWorld } from "./engine/strata/world2d"; export { countries, shapeOf, REGIONS } from "./tools/strata-lab/painted/regions"; export { setLand, shaped } from "./tools/strata-lab/vista/land"; export { buildBand } from "./tools/strata-lab/vista/grids"; export { pointAt } from "./tools/strata-lab/vista/journey";`, resolveDir: root, loader: "ts" }, bundle: true, format: "esm", target: "es2022", minify: !process.argv.includes("--names"), write: false, logLevel: "error" })).outputFiles[0].text,
  { generateWorld, countries, shapeOf, REGIONS, setLand, shaped, buildBand, pointAt } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`),
  L = kept && existsSync(kept) ? deserialize(readFileSync(kept)) : countries(generateWorld(Number(opt("seed", "20261224")), { n: 512 }));
if (kept && !existsSync(kept)) writeFileSync(kept, serialize(L));
setLand(L);
shaped(shapeOf(L, L.region));
const all = createHash("sha256"),
  total = [0, 0, 0],
  points = [0, 0, 0],
  rows = [];
let begun = 0;
for (const p of L.route.parts) {
  const at = (u) => pointAt(L.route.coarse, L.route.coarseAt, L.route.from + begun + (p.to - begun) * u),
    say = [];
  for (const [where, u] of [["middle", 0.5], ["border", 1]])
    for (const [gi, cell, n, r] of [[0, 2, 1024, 64], [1, 16, 1024, 64]]) {
      const [x, z] = at(u),
        spec = { x0: Math.round(x / cell) * cell - (n / 2) * cell, z0: Math.round(z / cell) * cell - (n / 2) * cell, cell, n },
        t = performance.now(),
        b = buildBand(gi, n / 2, n / 2 + r, spec, [], 6),
        ms = performance.now() - t;
      total[gi] += ms;
      points[gi] += n * r;
      say.push(`${((1000 * ms) / (n * r)).toFixed(2)}`);
      const h = createHash("sha256");
      for (const a of [b.h, b.nrm, b.kind, b.trees]) if (a) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
      const got = h.digest("hex").slice(0, 8);
      all.update(got);
      say.push(got);
    }
  rows.push(`${REGIONS[p.region].name.padEnd(16)} middle: 2 m ${say[0]} us ${say[1]}, 16 m ${say[2]} us ${say[3]}; border: 2 m ${say[4]} us ${say[5]}, 16 m ${say[6]} us ${say[7]}`);
  begun = p.to;
}
{
  const n = 1024, t = performance.now(), b = buildBand(2, 512, 576, { x0: L.n * L.cell / 2 - 51200, z0: L.n * L.cell / 2 - 51200, cell: 100, n }, [], 6);
  total[2] = performance.now() - t;
  points[2] = 64 * n;
  all.update(Buffer.from(b.h.buffer)).update(b.kind).update(b.nrm);
}
if (process.argv.includes("--say")) console.log(rows.join("\n"));
console.log(`a point: 2 m ${((1000 * total[0]) / points[0]).toFixed(2)} us, 16 m ${((1000 * total[1]) / points[1]).toFixed(2)} us, 100 m ${((1000 * total[2]) / points[2]).toFixed(2)} us; the land: ${all.digest("hex").slice(0, 16)}`);
