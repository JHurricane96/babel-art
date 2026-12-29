// @ts-nocheck (runs in Node, whose types this project does not have)
// The layouts of a land over some days (../lands/score.ts), by arithmetic alone: what is wrong with them, and how alike the ground of any two days is (as alike.ts, but on the land's own shape, without the world: seconds for twenty days).
//   npx tsx painted/sums/scores.ts [--land="Great canyon"] [--from=20261228] [--times=20] [--map=OUT.png] [--part=K: which twelve of them on the map]
import { execFileSync } from "node:child_process";
import { CAVE, CAVELAND, CAVE_LONG, caveLine } from "../caves";
import { CAN, CANYONLAND } from "../lands/canyon";
import { TRIES, chosen, dayOf } from "../lands/score";
import { BYWAY, LAID } from "../regions";
const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, name = opt("land", "Great canyon"), from = opt("from", "20261228"),
  // (a land's layouts, on which days it comes, how much of it is told, and what is said of a layout)
  LANDS = {
    "Great canyon": { of: CANYONLAND, on: (n) => n % 3 === 1, long: 5000, say: () => `${CAN.scenes.map((q) => `${q.name === CAN.great ? q.name.toUpperCase() : q.name} ${Math.round(q.at)}`).join(", ")}; bench ${CAN.bench.toFixed(0)}, river ${CAN.river.toFixed(0)}, ${CAN.wide.toFixed(0)} wide, down ${CAN.down.map((v) => v.toFixed(0))}, up ${CAN.up.map((v) => v.toFixed(0))}`, things: () => CAN.scenes.filter((t) => !["stones", "rest"].includes(t.name)).map((t) => [t.name, t.at]), skip: (s) => (CAN.crossing && Math.abs(s - CAN.crossing.at) < CAN.crossing.gap + 6) || (CAN.spring && Math.abs(s - CAN.spring.at) < 30) },
    "Glowing caves": { of: CAVELAND, on: (n) => Math.floor(n / 2) % 2 === 0, long: CAVE_LONG, say: () => `${CAVE.kind}, in at ${CAVE.mouth.toFixed(0)}, out at ${CAVE.out.toFixed(0)}, halls ${CAVE.halls.map((h) => `${h.from.toFixed(0)} to ${h.to.toFixed(0)} (${(2 * h.w).toFixed(0)} wide, ${h.high.toFixed(0)} high)`).join(", ")}, the hole at ${CAVE.mid.toFixed(0)}, ${(CAVE.hd).toFixed(0)}; ${CAVE.caps.length} toadstools, ${CAVE.huts.length} huts`, things: () => [["hall", CAVE.great.mid], ["hole", CAVE.mid], ["mouth", CAVE.mouth]], skip: () => false, line: caveLine },
  }, X = LANDS[name], shape = BYWAY[name], days = [];
for (let t = Date.UTC(+from.slice(0, 4), +from.slice(4, 6) - 1, +from.slice(6, 8)); days.length < +opt("times", 20); t += 864e5) { const d = new Date(t), day = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); if (X.on(dayOf(day))) days.push(day); }
const D = [30, 60, 120, 200, 300].flatMap((d) => [-d, d]), n0 = Math.round((X.long - 400) / 40) + 1, S = Array.from({ length: n0 }, (_, i) => 200 + 40 * i), all = [], corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); }, mid = (l) => l.reduce((a, b) => a + b, 0) / l.length;
let ms = 0; const H = (day, s, d) => shape({ x: s + (day % 1000) * 977, z: d + (day % 100) * 1931, base: 0, s, d }), high = (day, s, d) => H(day, s, d).h;
for (const day of days) {
  const t = performance.now(), c = chosen(X.of, day); ms += performance.now() - t; LAID[name](day, c.go);
  const at = X.line ?? (() => 0); let steep = 0; for (let s = 0; s < X.long; s += 2) if (!X.skip(s)) steep = Math.max(steep, Math.abs(high(day, s + 2, at(s + 2)) - high(day, s, at(s))) / 2);
  all.push({ day, h: S.flatMap((s) => { const y = high(day, s, 0); return D.map((d) => high(day, s, d) - y); }), things: X.things() });
  console.log(`${day}${c.go ? ` (try ${c.go + 1} of ${TRIES})` : ""}: ${X.say()}, steepest ${steep.toFixed(2)}${c.faults.length ? ` FAULTS: ${c.faults.join("; ")}` : ""}`);
}
const common = D.map((_, k) => mid(all.flatMap((o) => S.map((_, i) => o.h[i * D.length + k])))), own = all.map((o) => o.h.map((v, i) => v - common[i % D.length])), raw = [], less = []; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) raw.push(corr(all[i].h, all[j].h)), less.push(corr(own[i], own[j]));
console.log(`${all.length} days: ground alike, raw ${mid(raw).toFixed(3)} (at most ${Math.max(...raw).toFixed(3)}), with what all have in common taken out ${mid(less).toFixed(3)} (at most ${Math.max(...less).toFixed(3)}); ${(ms / days.length).toFixed(1)} ms a day to lay out`);
const near = all.flatMap((o, i) => o.things.flatMap(([k, at]) => { const m = all.slice(Math.max(0, i - 3), i).flatMap((q) => q.things.filter((u) => u[0] === k).map((u) => Math.abs(u[1] - at))); return m.length ? [Math.min(...m)] : []; })); console.log(`great things within 150 m of where the same stood the last three times: ${near.filter((q) => q < 150).length} of ${near.length}`);
const map = opt("map");
if (map) {
  // from above, the whole land from left to right, 1.4 km from top to bottom, twelve days
  const p = +opt("part", 0), k = X.long / 1000, w = 1000, hh = Math.round(1400 / k), l = days.slice(12 * p, 12 * p + 12), rows = Math.ceil(l.length / 2), img = Buffer.alloc(2 * (w + 8) * rows * (hh + 8) * 3, 255), lo = Math.min(...all.flatMap((o) => o.h));
  l.forEach((day, n) => { LAID[name](day); const h = new Float32Array(w * hh), wet = new Uint8Array(w * hh); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const o = H(day, i * k, (j - hh / 2) * k); h[j * w + i] = o.h; wet[j * w + i] = o.level > o.h ? 1 : 0; } const ox = (n % 2) * (w + 8), oy = Math.floor(n / 2) * (hh + 8);
    for (let j = 1; j < hh; j++) for (let i = 1; i < w; i++) { const q = j * w + i, gx = (h[q] - h[q - 1]) / k, gy = (h[q] - h[q - w]) / k, sh = Math.max(0.15, (0.6 - 0.5 * gx - 0.6 * gy) / Math.hypot(gx, gy, 1)), t = Math.max(0, Math.min(1, -h[q] / Math.max(60, -lo))), c = wet[q] ? [70, 150, 190] : [235 - 120 * t, 205 - 130 * t, 160 - 80 * t].map((v) => Math.min(255, v * (0.35 + 0.95 * sh))), way = Math.abs(j - hh / 2 - (X.line?.(i * k) ?? 0) / k) < 1.1; for (let a = 0; a < 3; a++) img[((oy + j) * 2 * (w + 8) + ox + i) * 3 + a] = way ? [220, 20, 20][a] : c[a]; } });
  execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.frombytes('RGB',(int(sys.argv[1]),int(sys.argv[2])),sys.stdin.buffer.read()).save(sys.argv[3])", String(2 * (w + 8)), String(rows * (hh + 8)), map], { input: img, maxBuffer: 1e9 });
}
