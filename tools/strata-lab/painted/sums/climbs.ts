// @ts-nocheck (runs in Node, whose types this project does not have)
// The day's climb by arithmetic (climb.ts): where it leaves the road and comes back, how high it goes, how steep and how wide it is, and whether the land really has the path in it.
//   node worlds.mjs OUT --days=3 && npx tsx painted/sums/climbs.ts OUT 20261224 ... [--find: look for it anew, and say what was refused]
import { setLand, ground, land, uncut } from "../../vista/land";
import { cumulativeOf } from "../../vista/journey";
import { climb } from "../climb";
import { dayOf } from "../road";
import { openDay } from "./opened";
const args = process.argv.slice(2), [dir, ...days] = args.filter((a) => !a.startsWith("--"));
for (const day of days) {
  const { road: R } = openDay(dir, day), t0 = performance.now(), L = land(), c = args.includes("--find") ? climb(R, (s) => console.log(`   ${s}`)) : L.climb;
  if (!c) { console.log(`     ${day}: no climb`); continue; }
  setLand({ ...L, climb: c });
  const P = c.path, at = cumulativeOf(P.map((p) => [p[0], p[1]])), y = P.map((p) => p[2]), top = c.top; let steep = 0, off = 0, side = 0, tilt = 0, bend = 0;
  P.forEach(([x, z, h, w], i) => {
    if (i) steep = Math.max(steep, Math.abs(h - y[i - 1]) / (at[i] - at[i - 1]));
    off = Math.max(off, Math.abs(ground(x, z) - h)); side = Math.max(side, Math.abs(uncut(() => ground(x, z)) - h));
    const turns = i > 2 && i < P.length - 3 ? Math.abs(Math.atan2(Math.sin(Math.atan2(P[i + 3][1] - z, P[i + 3][0] - x) - Math.atan2(z - P[i - 3][1], x - P[i - 3][0])), Math.cos(Math.atan2(P[i + 3][1] - z, P[i + 3][0] - x) - Math.atan2(z - P[i - 3][1], x - P[i - 3][0])))) : 0;
    // (in a bend the edge of one leg is the middle of the next)
    if (i && i < P.length - 1 && turns < 0.7) { const l = Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1]), nx = -(P[i + 1][1] - P[i - 1][1]) / l, nz = (P[i + 1][0] - P[i - 1][0]) / l; for (const s of [-1, 1]) tilt = Math.max(tilt, Math.abs(ground(x + s * nx * (w - 0.4), z + s * nz * (w - 0.4)) - h)); }
    if (i > 2 && i < P.length - 3) { const a = Math.atan2(z - P[i - 3][1], x - P[i - 3][0]), b = Math.atan2(P[i + 3][1] - z, P[i + 3][0] - x); bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))); }
  });
  // teeth: how far the land as it is drawn (a point every 2 m, straight between) lies from the land itself, within 9 m of the path: the worst, and the worst of the hillside without it
  const drawn = (x, z) => { const i = Math.floor(x / 2) * 2, j = Math.floor(z / 2) * 2, u = (x - i) / 2, v = (z - j) / 2; return (ground(i, j) * (1 - u) + ground(i + 2, j) * u) * (1 - v) + (ground(i, j + 2) * (1 - u) + ground(i + 2, j + 2) * u) * v; }, teeth = [], teeth0 = [];
  P.forEach(([x, z], i) => { if (!i || i > top) return; const l = Math.hypot(x - P[i - 1][0], z - P[i - 1][1]), nx = -(z - P[i - 1][1]) / l, nz = (x - P[i - 1][0]) / l; for (let o = -9; o <= 9; o += 0.7) { const a = x + nx * o, b = z + nz * o; teeth.push(Math.abs(drawn(a, b) - ground(a, b))); teeth0.push(uncut(() => Math.abs(drawn(a, b) - ground(a, b)))); } });
  teeth.sort((a, b) => b - a), teeth0.sort((a, b) => b - a); const jag = teeth[Math.floor(teeth.length / 100)];
  const bad = steep > 0.36 || off > 0.4 || tilt > 2.5 || jag > 0.4;
  console.log(`${bad ? "BAD " : "ok  "} ${day}: leaves the road at ${(dayOf(R, R.climb?.from ?? c.from) / 1000).toFixed(2)} km of the day, is at the top at ${R.climb ? (dayOf(R, R.climb.top) / 1000).toFixed(2) : "?"} and back at ${(dayOf(R, R.climb?.to ?? c.to) / 1000).toFixed(2)}; ${at[top].toFixed(0)} m up and ${(at.at(-1) - at[top]).toFixed(0)} m down, ${(y[top] - y[0]).toFixed(0)} m over where it leaves and ${(y[top] - y.at(-1)).toFixed(0)} over where it returns; steepest ${steep.toFixed(2)}, sharpest bend ${((bend * 180) / Math.PI).toFixed(0)} degrees within 30 m; cut or banked by ${side.toFixed(1)} m at most; the land is ${off.toFixed(2)} m off the path in its middle, ${tilt.toFixed(1)} at its edge; drawn every 2 m it is ${jag.toFixed(2)} m off itself at one point in a hundred, ${teeth[0].toFixed(2)} at the worst (the bare hillside ${teeth0[Math.floor(teeth0.length / 100)].toFixed(2)}, ${teeth0[0].toFixed(2)}); top at ${P[top][0]}, ${P[top][1]}, looking ${((c.az * 180) / Math.PI).toFixed(0)} degrees; ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
// Does everybody who begins before it come by it, and on foot? From each of the day's places, the way as the page leads it.
import { cumulativeOf as along } from "../../vista/journey";
import { lead, metreOf } from "../road";
for (const day of args.includes("--find") ? [] : days) {
  const { road: R, spots } = openDay(dir, day), c = R.climb; if (!c) continue;
  const top = R.way[R.at.findIndex((m) => m >= c.top - 0.5)], said = spots.map((p, i) => { const l = lead(R, p, p.on === undefined ? R.spurs[i] : undefined), k = l.wayAt[l.way.reduce((b, q, n) => (Math.hypot(q[0] - top[0], q[1] - top[1]) < Math.hypot(l.way[b][0] - top[0], l.way[b][1] - top[1]) ? n : b), 0)] - l.past, off = Math.min(...l.way.map((q) => Math.hypot(q[0] - top[0], q[1] - top[1]))), s = p.on ?? metreOf(R, p.at), before = s < c.top + 1; return { km: (p.at / 1000).toFixed(1), off, k, ok: off < 1 && (before ? k > -1 : k < 1), own: p.on !== undefined }; });
  console.log(`${said.every((q) => q.ok) ? "ok  " : "BAD "} ${day}: from its places the top lies ${said.map((q) => `${q.km}${q.own ? " (the top itself)" : ""}: ${q.off < 1 ? `${q.k.toFixed(0)} m on` : `NOT on the way, ${q.off.toFixed(0)} m off`}`).join("; ")}`);
}
