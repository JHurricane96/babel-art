// Finds for each speed how the hips have to go so that the knee does what is measured on adults, with the mover itself: `npx tsx motion/steer/fit.ts` prints the rows for gaits.ts (half a minute).
import { ADULT } from "../adult";
import { RUN_ROWS, type Row, WALK_ROWS, drawAll } from "./gaits";
import { Mover } from "./mover";
const KW = [7, 11, 16, 18, 16, 13, 10, 8, 7, 8, 11], KR = ADULT.run.knee;
/** The knee over a stride at a speed, 40 moments, and how far the leg is stretched. */
function knees(v: number, runs: boolean): { k: number[]; long: number } { const m = new Mover(), D = 1 / 60, s = Array(40).fill(0), n = Array(40).fill(0); let long = 0; m.v = v; m.runs = runs ? 1 : 0; m.force = runs ? 1 : 0; for (let t = 0; t < 7; t += D) { m.step(D, { v, yaw: 0 }); if (t < 2.5) continue; const o = m.pose(), p = (m.phase % 1) * 40, j = Math.round(p) % 40; if (Math.abs(p - Math.round(p)) < 0.4) (s[j] += o.told.knee[0]), n[j]++; long = Math.max(long, m.asked); } return { k: s.map((x, i) => (n[i] ? x / n[i] : NaN)), long }; }
function cost(r: Row, runs: boolean): number {
  drawAll(); const { k, long } = knees(Math.max(0.3, r[0]), runs); let e = 0; const big = Math.min(1, r[3]);
  if (!runs) for (let i = 0; i <= 20; i++) { const j = i / 2, a = Math.floor(j), w = KW[a] + (j - a) * ((KW[a + 1] ?? KW[a]) - KW[a]), want = 8 + (w - 8) * big; if (Number.isFinite(k[i])) e += (k[i] - want) ** 2; }
  else { for (let i = 0; i < 40; i++) { const j = i / 2, a = Math.floor(j), w = KR[a % 20] + (j - a) * (KR[(a + 1) % 20] - KR[a % 20]), p = i / 40; if (Number.isFinite(k[i]) && (p < r[2] + 0.06 || p > 0.88)) e += (k[i] - w) ** 2 * (p > 0.88 ? 1.5 : 1); } }
  return e + 4e6 * Math.max(0, long - 0.9945) ** 2 + 3e5 * (r[7] ** 2 + r[8] ** 2) + 900 * (r[9] - (runs ? 0.36 : 0.44)) ** 2;
}
for (const [name, rows, runs] of ([["WALK", WALK_ROWS, false], ["RUN", RUN_ROWS, true]] as const).filter(([n]) => !process.argv[2] || n === process.argv[2])) for (const r of rows) {
  /* (at a run the hips fall as things fall between two steps: only how high they are, and how far ahead the foot lands) */ const at = runs ? [4, 9] : [4, 5, 6, 7, 8, 9], d = runs ? [0.004, 0.02] : [0.004, 0.004, 0.004, 0.0015, 0.0015, 0.02]; let best = cost(r, runs); const first = best;
  for (let round = 0; round < 26 && Math.max(...d.slice(0, runs ? 1 : 3)) > 1e-4; round++) for (let i = 0; i < at.length; i++) { const x = r[at[i]]; let hit = false; for (const s of [1, -1]) { r[at[i]] = x + s * d[i]; const c = cost(r, runs); if (c < best) { (best = c), (hit = true), (d[i] *= 1.5); break; } r[at[i]] = x; } if (!hit) d[i] *= 0.5; }
  cost(r, runs); const { k, long } = knees(Math.max(0.3, r[0]), runs); console.log(`${name} [${r.map((x) => +x.toFixed(4)).join(", ")}],  // off ${first.toFixed(0)} -> ${best.toFixed(0)}, leg ${(100 * long).toFixed(1)} %; knee ${k.filter((_, i) => i % 2 === 0).map((x) => x.toFixed(0)).join(" ")}`);
}
