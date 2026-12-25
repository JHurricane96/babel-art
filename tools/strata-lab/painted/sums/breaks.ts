// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the land break off anywhere: jump by more than half a metre from one centimetre to the next, with level ground on both sides? A shape that ends at a radius while it is not yet nothing does that, and it stands
// there as a long even wall, which the lattice of 2 m draws as a row of teeth. (Terrace walls are such breaks on purpose.) By arithmetic, a minute a day:
//   npx tsx tools/strata-lab/painted/sums/breaks.ts DAY.bin,DAY.bin [half the side of the square looked at round each place, m: 300]
import { BIOMES } from "../../../../engine/strata/biomes";
import { biomeAt, ground } from "../../vista/land";
import { openDay } from "./opened";
const [files, half = "300"] = process.argv.slice(2), R = Math.round(Number(half) / 2) * 2, n = R + 1, all = new Map();
for (const file of files.split(",")) {
  const { spots } = openDay(file), day = /(\d{8})\.bin/.exec(file)?.[1];
  for (const p of spots) {
    const x0 = Math.round(p.x / 2) * 2 - R, z0 = Math.round(p.z / 2) * 2 - R, H = new Float32Array(n * n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) H[r * n + c] = ground(x0 + c * 2, z0 + r * 2);
    for (let r = 2; r < n - 2; r++) for (let c = 2; c < n - 2; c++) for (const [d, ex, ez] of [[1, 1, 0], [n, 0, 1]]) {
      const i = r * n + c, step = H[i + d] - H[i], a = H[i] - H[i - d], b = H[i + 2 * d] - H[i + d];
      if (Math.abs(step) < 0.6 || Math.abs(a) > 0.2 * Math.abs(step) || Math.abs(b) > 0.2 * Math.abs(step)) continue;
      // (halved till the two ends are a centimetre apart: is the step still there?)
      const X = x0 + c * 2, Z = z0 + r * 2; let lo = 0, hi = 2, l = H[i], h = H[i + d];
      while (hi - lo > 0.01) { const m = (lo + hi) / 2, g = ground(X + ex * m, Z + ez * m); if (Math.abs(g - l) > Math.abs(h - g)) (hi = m), (h = g); else (lo = m), (l = g); }
      if (Math.abs(h - l) < 0.5) continue;
      const name = BIOMES[biomeAt(X, Z, 2)]?.name ?? "?", q = all.get(name) ?? { n: 0, most: 0, days: new Set() };
      q.n++; q.days.add(day); if (Math.abs(h - l) > q.most) (q.most = Math.abs(h - l)), (q.at = `${day} ${(p.at / 1000).toFixed(1)} km, ${(X - p.x).toFixed(0)} ${(Z - p.z).toFixed(0)}: ${l.toFixed(2)} to ${h.toFixed(2)}`);
      all.set(name, q);
    }
  }
}
for (const [name, q] of [...all].sort((a, b) => b[1].n - a[1].n)) console.log(`${name}: ${q.n} places where it breaks off (${q.days.size} days), at most by ${q.most.toFixed(1)} m (${q.at})`);
if (!all.size) console.log("no breaks");
