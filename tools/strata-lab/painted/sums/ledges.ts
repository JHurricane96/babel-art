// @ts-nocheck (runs in Node, whose types this project does not have)
// Where could the walk climb to a place high over the land? From every point of the road in a country the easiest climb to all the ground round about, by arithmetic; and of the places reached those from
// which one looks far down, over a brink.   node worlds.mjs OUT --days=3 && npx tsx painted/sums/ledges.ts OUT "High peaks" 20261224 ...
import { G, biomeAt, ground } from "../../vista/land";
import { pointAt } from "../../vista/journey";
import { REGIONS, regionOf } from "../regions";
import { dayOf } from "../road";
import { openDay } from "./opened";
const [dir, country, ...days] = process.argv.slice(2), STEP = 12, SIDE = 1100,
  /** How steep a way may be along itself; how steep the hillside may be that it is cut into (above that it would be a wall on one side and air on the other for more than a man's height). */
  ALONG = 0.32, ACROSS = 1.3;
for (const day of days) {
  const t0 = performance.now(), { road: R } = openDay(dir, day), end = R.at[R.at.length - 1], on = [];
  for (let s = 0; s < end; s += 25) { const [x, z] = pointAt(R.way, R.at, s); if (REGIONS[regionOf(biomeAt(x, z))]?.name === country) on.push([x, z, s]); }
  if (!on.length) { console.log(`${day}: the road does not come through ${country}`); continue; }
  const x0 = Math.min(...on.map((p) => p[0])) - SIDE, z0 = Math.min(...on.map((p) => p[1])) - SIDE, w = Math.ceil((Math.max(...on.map((p) => p[0])) + SIDE - x0) / STEP), h = Math.ceil((Math.max(...on.map((p) => p[1])) + SIDE - z0) / STEP), H = new Float32Array(w * h), wet = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = ground(x0 + i * STEP, z0 + j * STEP); H[j * w + i] = g; wet[j * w + i] = G.level > g + 0.2 ? 1 : 0; }
  // the easiest climb from the road to everywhere
  const D = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), src = new Float32Array(w * h), heap = [];
  const push = (k, d) => { heap.push([d, k]); let c = heap.length - 1; while (c && heap[(c - 1) >> 1][0] > heap[c][0]) { const p = (c - 1) >> 1; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } }, pop = () => { const a = heap[0], b = heap.pop(); if (heap.length) { heap[0] = b; let c = 0; for (;;) { let m = c; for (const q of [2 * c + 1, 2 * c + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return a; };
  for (const [x, z, s] of on) { const k = Math.round((z - z0) / STEP) * w + Math.round((x - x0) / STEP); if (D[k]) (D[k] = 0), (src[k] = s), push(k, 0); }
  const N = []; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) if ((di || dj) && Math.abs(di * dj) !== 4 && !(di * dj === 0 && Math.abs(di + dj) === 2)) N.push([di, dj, Math.hypot(di, dj) * STEP]);
  while (heap.length) {
    const [d, k] = pop(); if (d > D[k] + 1e-3) continue; const i = k % w, j = (k / w) | 0; if (i < 3 || j < 3 || i > w - 4 || j > h - 4) continue;
    const gx = (H[k + 1] - H[k - 1]) / (2 * STEP), gz = (H[k + w] - H[k - w]) / (2 * STEP);
    for (const [di, dj, l] of N) { const q = k + dj * w + di; if (wet[q]) continue; const up = Math.abs(H[q] - H[k]) / l; if (up > ALONG) continue; const cross = Math.abs(gx * -dj + gz * di) / Math.hypot(di, dj); if (cross > ACROSS) continue; const e = d + l * (1 + 2 * up + 1.2 * Math.max(0, cross - 0.35)); if (e < D[q]) (D[q] = e), (from[q] = k), (src[q] = src[k]), push(q, e); }
  }
  // the view from each: how far below the land lies, 150 to 1400 m off, over the best sixth of the round; and how soon it falls away
  const found = [];
  for (let j = 6; j < h - 6; j += 2) for (let i = 6; i < w - 6; i += 2) {
    const k = j * w + i; if (D[k] > 2600) continue; const x = x0 + i * STEP, z = z0 + j * STEP, y = H[k], down = [], brink = [];
    let quick = 0; for (let a = 0; a < 12; a++) { const g = ground(x + Math.sin((a * Math.PI) / 6) * 60, z + Math.cos((a * Math.PI) / 6) * 60); brink.push(y - g); if (y - g > 30) quick++; } if (!quick) continue;
    for (let a = 0; a < 24; a++) { const sx = Math.sin((a * Math.PI) / 12), sz = Math.cos((a * Math.PI) / 12); let ridge = -1e9, sum = 0, n = 0; for (let r = 30; r < 1400; r *= 1.16) { const g = ground(x + sx * r, z + sz * r), up = (g - y - 1.7) / r; if (up >= ridge - 0.004 && r >= 150) (sum += y - g), n++; ridge = Math.max(ridge, up); } down.push(n > 3 ? sum / n : 0); }
    let best = 0, dir1 = 0; for (let a = 0; a < 24; a++) { const m = (down[a] + down[(a + 1) % 24] + down[(a + 2) % 24] + down[(a + 3) % 24]) / 4; if (m > best && brink[Math.round((a + 1.5) / 2) % 12] > 25) (best = m), (dir1 = a + 1.5); }
    if (best > 70) found.push({ k, x, z, y, best, az: dir1 * 15, len: 0 });
  }
  const picks = []; for (const f of found.sort((a, b) => b.best - D[b.k] / 25 - (a.best - D[a.k] / 25))) if (picks.length < 6 && picks.every((p) => Math.hypot(p.x - f.x, p.z - f.z) > 350)) picks.push(f);
  console.log(`${day}: ${country}, ${(on.length * 25 / 1000).toFixed(1)} km of road, day ${(dayOf(R, on[0][2]) / 1000).toFixed(1)} to ${(dayOf(R, on[on.length - 1][2]) / 1000).toFixed(1)} km; ${found.length} places that look over 70 m down can be walked to; ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  for (const p of picks) { const way = [p.k]; while (from[way[0]] >= 0) way.unshift(from[way[0]]); let len = 0, cut = 0, steep = 0, low = 1e9; way.forEach((k, n) => { low = Math.min(low, H[k]); if (!n) return; const a = way[n - 1], di = (k % w) - (a % w), dj = ((k / w) | 0) - ((a / w) | 0), l = Math.hypot(di, dj) * STEP; len += l; steep = Math.max(steep, Math.abs(H[k] - H[a]) / l); const gx = (H[k + 1] - H[k - 1]) / (2 * STEP), gz = (H[k + w] - H[k - w]) / (2 * STEP); if (Math.abs(gx * -dj + gz * di) / Math.hypot(di, dj) > 0.45) cut += l; });
    console.log(`   leaves the road at ${(dayOf(R, src[p.k]) / 1000).toFixed(2)} km, climbs ${(p.y - H[way[0]]).toFixed(0)} m over ${len.toFixed(0)} m (steepest ${steep.toFixed(2)}, ${cut.toFixed(0)} m of it to be cut into the slope); looks ${p.best.toFixed(0)} m down toward ${p.az.toFixed(0)} degrees; at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); }
}
