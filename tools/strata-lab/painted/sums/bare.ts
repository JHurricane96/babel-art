// @ts-nocheck (runs in Node, whose types this project does not have)
// How bare is the misty moor? By its layouts alone, over some days: every 20 m of the way, how large the largest thing stands in view (degrees from foot to top, within 40 degrees of ahead, no nearer than 8 m), and on how much of the way it is a speck.
//   npx tsx painted/sums/bare.ts [DAY ...]
import { MOOR, moorMarks, setMoor } from "../lands/moor";
const days = process.argv.slice(2).map(Number), HIGH = { menhir: (p) => p.params?.h ?? 3, trilithon: () => 5, castle: () => 22, ruin: (p) => 4.5 * (p.size ?? 1), "painted-moorhut": () => 4, onetree: (p) => p.params.h, fieldwall: () => 1.7, "painted-outcrop-granite": (p) => 3.8 * p.size, "painted-erratic-granite": (p) => 2.5 * p.size, "painted-boulder-granite": (p) => 1.4 * p.size, cairn: (p) => 1.6 * (p.size ?? 1), "painted-waystone": () => 1.5, "painted-peatcut": () => 1.2 };
let sum = 0; const l = days.length ? days : [20261230, 20270101, 20270103, 20270105, 20270107, 20270109];
for (const day of l) {
  setMoor(day); const M = MOOR, T = [...moorMarks().flat().filter((p) => HIGH[p.model]).map((p) => [p.s, p.d, HIGH[p.model](p) + (p.model === "castle" ? M.castle.up : 0)]), ...(M.tor ? [[M.tor.s, M.tor.d, M.tor.up]] : [])], N = [], at = [];
  for (let s = 100; s < 4900; s += 20) { let best = 0; for (const [a, d, h] of T) { const on = a - s, o = Math.hypot(on, d); if (on > 0 && o > 8 && Math.abs(d) < 0.84 * on) best = Math.max(best, (Math.atan2(h, o) * 180) / Math.PI); } N.push(best); if (best < 2.5) at.push(s); }
  let long = 0, run = 0; for (const v of N) (run = v < 2.5 ? run + 20 : 0), (long = Math.max(long, run)); const bare = at.length / N.length; sum += bare;
  console.log(`${day} (${M.great}): nothing over 2.5 degrees on ${(100 * bare).toFixed(0)}% of the way, ${long} m in one go at the longest; over 6 degrees on ${((100 * N.filter((v) => v > 6).length) / N.length).toFixed(0)}%`);
}
console.log(`on the mean ${((100 * sum) / l.length).toFixed(0)}% of the way with nothing but specks`);
