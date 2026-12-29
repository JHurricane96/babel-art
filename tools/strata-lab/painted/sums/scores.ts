// @ts-nocheck (runs in Node, whose types this project does not have)
// The scores of a land over some days, by arithmetic alone: which scenes, where, what is wrong with them, and how alike the ground of any two days is (as alike.ts, but on the land's own shape, without the world: a second for twenty days).
//   npx tsx painted/sums/scores.ts [--from=20261228] [--times=20] [--map=OUT.png] [--part=K: which twelve of them on the map]
import { execFileSync } from "node:child_process";
import { CANYONLAND, CAN, canyon, canyonWay, rimAt, setCanyon, handAt } from "../lands/canyon";
import { chosen } from "../lands/score";
const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, from = opt("from", "20261228"), t0 = Date.UTC(+from.slice(0, 4), +from.slice(4, 6) - 1, +from.slice(6, 8)), days = []; for (let t = t0; days.length < +opt("times", 20); t += 864e5) if (Math.round(t / 864e5) % 3 === 1) { const d = new Date(t); days.push(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()); }
const D = [30, 60, 120, 200, 300].flatMap((d) => [-d, d]), S = Array.from({ length: 116 }, (_, i) => 200 + 40 * i), all = [], corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); }, mid = (l) => l.reduce((a, b) => a + b, 0) / l.length;
let ms = 0; const H = (day, s, d) => canyon({ x: s + (day % 1000) * 977, z: d + (day % 100) * 1931, base: 0, s, d }).h;
for (const day of days) {
  const t = performance.now(), c = chosen(CANYONLAND, day); ms += performance.now() - t; setCanyon(day, c.go);
  let steep = 0; for (let s = 0; s < 5000; s += 2) if (!(CAN.crossing && Math.abs(s - CAN.crossing.at) < CAN.crossing.gap + 6) && !(CAN.spring && Math.abs(s - CAN.spring.at) < 30)) steep = Math.max(steep, Math.abs(H(day, s + 2, 0) - H(day, s, 0)) / 2);
  all.push({ day, h: S.flatMap((s) => { const y = canyonWay(s); return D.map((d) => H(day, s, d) - y); }), scenes: CAN.scenes }); const side = sideOf(day);
  console.log(`${day}${c.go ? ` (try ${c.go + 1})` : ""}: ${CAN.scenes.map((q) => `${q.name === CAN.great ? q.name.toUpperCase() : q.name} ${Math.round(q.at)}`).join(", ")}; bench ${CAN.bench.toFixed(0)}, river ${CAN.river.toFixed(0)}, ${CAN.wide.toFixed(0)} wide, down ${CAN.down.map((v) => v.toFixed(0))}, up ${CAN.up.map((v) => v.toFixed(0))}, steepest ${steep.toFixed(2)}${c.faults.length ? ` FAULTS: ${c.faults.join("; ")}` : ""}`);
}
function sideOf() { return 1; }
const common = D.map((_, k) => mid(all.flatMap((o) => S.map((_, i) => o.h[i * D.length + k])))), own = all.map((o) => o.h.map((v, i) => v - common[i % D.length])), raw = [], less = []; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) raw.push(corr(all[i].h, all[j].h)), less.push(corr(own[i], own[j]));
console.log(`${all.length} days: ground alike, raw ${mid(raw).toFixed(3)} (at most ${Math.max(...raw).toFixed(3)}), with what all have in common taken out ${mid(less).toFixed(3)} (at most ${Math.max(...less).toFixed(3)}); ${(ms / days.length).toFixed(1)} ms a day to lay out`);
const near = all.flatMap((o, i) => o.scenes.filter((t) => !["stones", "rest"].includes(t.name)).flatMap((t) => { const m = all.slice(Math.max(0, i - 3), i).flatMap((q) => q.scenes.filter((u) => u.name === t.name).map((u) => Math.abs(u.at - t.at))); return m.length ? [[Math.min(...m), t.name]] : []; })); console.log(`scenes within 150 m of where the same stood the last three times: ${near.filter((q) => q[0] < 150).length} of ${near.length}`);
const map = opt("map");
if (map) {
  // from above, 5 km from left to right, 1.4 km from top to bottom, twelve days
  const p = +opt("part", 0), k = 5, w = 1000, hh = 280, l = days.slice(12 * p, 12 * p + 12), rows = Math.ceil(l.length / 2), img = Buffer.alloc(2 * (w + 8) * rows * (hh + 8) * 3, 255);
  l.forEach((day, n) => { setCanyon(day); const h = new Float32Array(w * hh); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) h[j * w + i] = H(day, i * k, (j - hh / 2) * k); const ox = (n % 2) * (w + 8), oy = Math.floor(n / 2) * (hh + 8);
    for (let j = 1; j < hh; j++) for (let i = 1; i < w; i++) { const q = j * w + i, gx = (h[q] - h[q - 1]) / k, gy = (h[q] - h[q - w]) / k, sh = Math.max(0.15, (0.6 - 0.5 * gx - 0.6 * gy) / Math.hypot(gx, gy, 1)), wet = h[q] < CAN.river + 0.5, t = Math.max(0, -h[q]) / 380, c = wet ? [70, 150, 190] : [235 - 120 * t, 205 - 130 * t, 160 - 80 * t].map((v) => Math.min(255, v * (0.35 + 0.95 * sh))), way = Math.abs(j - hh / 2) < 1.1, u = c.map((v, a) => (way ? [220, 20, 20][a] : v)); for (let a = 0; a < 3; a++) img[((oy + j) * 2 * (w + 8) + ox + i) * 3 + a] = u[a]; } });
  execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.frombytes('RGB',(int(sys.argv[1]),int(sys.argv[2])),sys.stdin.buffer.read()).save(sys.argv[3])", String(2 * (w + 8)), String(rows * (hh + 8)), map], { input: img, maxBuffer: 1e9 });
}
