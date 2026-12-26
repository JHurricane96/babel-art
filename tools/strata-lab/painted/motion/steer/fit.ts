// Finds for each speed how the hips have to go so that the knee does what is measured on adults, with the mover itself: `npx tsx motion/steer/fit.ts` prints the rows for gaits.ts (half a minute).
import { ADULT } from "../adult";
import { RUN_ROWS, type Row, WALK_ROWS, drawAll } from "./gaits";
import { Mover } from "./mover";
const KW = [7, 11, 16, 18, 16, 13, 10, 8, 7, 8, 11], KR = ADULT.run.knee;
/** The knee over a stride at a speed, 40 moments, and how far the leg is stretched. */
function knees(v: number, runs: boolean): { k: number[]; long: number } { const m = new Mover(), D = 1 / 60, s = Array(40).fill(0), n = Array(40).fill(0); let long = 0; m.v = v; m.runs = runs ? 1 : 0; m.force = runs ? 1 : 0; for (let t = 0; t < 7; t += D) { m.step(D, { v, yaw: 0 }); if (t < 2.5) continue; const o = m.pose(), p = (m.phase % 1) * 40, j = Math.round(p) % 40; if (Math.abs(p - Math.round(p)) < 0.4) (s[j] += o.told.knee[0]), n[j]++; long = Math.max(long, runs ? m.reached : m.asked); } return { k: s.map((x, i) => (n[i] ? x / n[i] : NaN)), long }; }
function cost(r: Row, runs: boolean): number {
  drawAll(); const { k, long } = knees(Math.max(0.3, r[0]), runs); let e = 0; const big = Math.min(1, r[3]);
  if (!runs) for (let i = 0; i <= 20; i++) { const j = i / 2, a = Math.floor(j), w = KW[a] + (j - a) * ((KW[a + 1] ?? KW[a]) - KW[a]), want = 8 + (w - 8) * big; if (Number.isFinite(k[i])) e += (k[i] - want) ** 2; }
  return e + 6e6 * Math.max(0, long - 0.9975) ** 2 + 3e5 * (r[7] ** 2 + r[8] ** 2) + 200 * (r[9] - 0.42) ** 2;
}
if (process.argv[2] !== "RUN") for (const r of WALK_ROWS) {
  if (process.argv[3] && !process.argv[3].split(",").map(Number).includes(r[0])) continue;
  const at = [4, 5, 6, 7, 8, 9], d = [0.004, 0.004, 0.004, 0.0015, 0.0015, 0.03]; let best = cost(r, false); const first = best;
  for (let round = 0; round < 26 && Math.max(...d.slice(0, 3)) > 1e-4; round++) for (let i = 0; i < at.length; i++) { const x = r[at[i]]; let hit = false; for (const s of [1, -1]) { r[at[i]] = x + s * d[i]; const c = cost(r, false); if (c < best) { (best = c), (hit = true), (d[i] *= 1.5); break; } r[at[i]] = x; } if (!hit) d[i] *= 0.5; }
  cost(r, false); const { k, long } = knees(Math.max(0.3, r[0]), false); console.log(`WALK [${r.map((x) => +x.toFixed(4)).join(", ")}],  // off ${first.toFixed(0)} -> ${best.toFixed(0)}, leg ${(100 * long).toFixed(1)} %; knee ${k.filter((_, i) => i % 2 === 0).map((x) => x.toFixed(0)).join(" ")}`);
}
// A run: how long a foot stands, how high the hips are, how far ahead the foot lands, and when the hips are lowest; how much they fly follows from things falling as they do.
if (process.argv[2] !== "WALK") for (const r of RUN_ROWS) {
  if (process.argv[3] && !process.argv[3].split(",").map(Number).includes(r[0])) continue;
  const x = [r[2], r[4], 0.34, 0.42], d = [0.015, 0.006, 0.03, 0.08], lo = [0.17, 0.86, 0.2, 0.2], hi = [0.44, 0.93, 0.46, 0.7], set = () => { const A = (0.82 * 9.81) / ((4 * Math.PI) / r[1]) ** 2, a = 4 * Math.PI * x[0] * x[3]; (r[2] = x[0]), (r[4] = x[1]), (r[9] = x[2]), (r[5] = -A * Math.cos(a)), (r[6] = -A * Math.sin(a)), (r[7] = r[8] = 0); };
  const want = 0.42 * Math.max(0.42, 1 - 0.13 * (r[0] - 1.2)), off = () => { set(); drawAll(); const { k, long } = knees(r[0], true); let e = 0, n = 0; for (let i = 0; i < 40; i++) { const j = i / 2, a = Math.floor(j), w = KR[a % 20] + (j - a) * (KR[(a + 1) % 20] - KR[a % 20]); if (Number.isFinite(k[i])) (e += (k[i] - w) ** 2 * (k[i] < 13 ? 5 : 1)), n++; } return (e / n) * 40 + 4e6 * Math.max(0, long - 0.985) ** 2 + 60000 * (x[0] - want) ** 2; };
  let best = off(); const first = best; for (let round = 0; round < 24 && Math.max(d[0], d[1], d[2]) > 4e-4; round++) for (let i = 0; i < 4; i++) { const y = x[i]; let hit = false; for (const s of [1, -1]) { x[i] = Math.max(lo[i], Math.min(hi[i], y + s * d[i])); const c = off(); if (c < best) { (best = c), (hit = true), (d[i] *= 1.4); break; } x[i] = y; } if (!hit) d[i] *= 0.5; }
  off(); const { k, long } = knees(r[0], true); console.log(`RUN [${r.map((x) => +x.toFixed(4)).join(", ")}],  // off ${first.toFixed(0)} -> ${best.toFixed(0)}, lowest at ${x[3].toFixed(2)} of a stance, leg ${(100 * long).toFixed(1)} %; knee ${k.filter((_, i) => i % 2 === 0).map((x) => x.toFixed(0)).join(" ")}`);
}
