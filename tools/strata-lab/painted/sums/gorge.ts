// @ts-nocheck (runs in Node, whose types this project does not have)
// Does whoever walks on the canyon's rim see into the gorge? By the land's own shape, straight on: of the way over the plain (before the way down, and after the way up), on how much of it 3 or more of 32 looks to the gorge's side (3 to 34 degrees off, what a picture holds) meet
// ground more than 25 m lower than the way; and how long one goes at a stretch without. A curve of the land's way moves this by some degrees.
//   npx tsx painted/sums/gorge.ts [DAY ...]
import { CAN, canyon, handAt, setCanyon } from "../lands/canyon";
const l = process.argv.slice(2).map(Number), days = l.length ? l : [20261228, 20261231, 20270103, 20270106, 20270109, 20270112, 20270115, 20270118, 20270121, 20270124, 20270127, 20270130]; let all = 0;
for (const day of days) {
  setCanyon(day); const H = (s, d) => canyon({ x: s + (day % 1000) * 977, z: d + (day % 100) * 1931, base: 0, s, d }).h; let n = 0, yes = 0, run = 0, long = 0, at = 0;
  for (let s = 100; s < 4900; s += 40) {
    if (s > CAN.down[0] - 40 && s < CAN.up[1] + 40) { run = 0; continue; }
    const h = H(s, 0), eye = h + 5.5, k = handAt(s); let seen = 0;
    for (let i = 0; i < 32; i++) { const a = ((3 + i) * Math.PI) / 180; let up = -1e9; for (let q = 12; q < 1100; q *= 1.05) { const y = H(s + q * Math.cos(a), k * q * Math.sin(a)), t = (y - eye) / q; if (t > up) { up = t; if (y < h - 25) { seen++; break; } } } }
    n++; if (seen >= 3) yes++, (run = 0); else if ((run += 40) > long) (long = run), (at = s);
  }
  all += yes / n; console.log(`${day}: into the gorge on ${((100 * yes) / n).toFixed(0)}% of the way over the plain, ${long} m at the longest without (until ${at} m)`);
}
console.log(`on the mean ${((100 * all) / days.length).toFixed(0)}%`);
