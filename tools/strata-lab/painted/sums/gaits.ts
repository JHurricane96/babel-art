// @ts-nocheck (runs in Node, whose types this project does not have)
// A caravan of ten over the way (lane.ts, `Gait`), and the three who come to it at 1x, at 6x, and at 1x that becomes 6x at any moment, from every distance: how near do they come (2.5 m is BAD), and how long does anybody stand (60 s is BAD)? One second.   npx tsx tools/strata-lab/painted/sums/gaits.ts
import { Gait } from "../lane";
const V = 1.53, backs = [0]; for (let i = 1; i < 10; i++) backs.push(backs[i - 1] + 7 + (i * 37 % 10) / 4);
const run = (d0, pace, change) => { const over = [[42, 53, 312, 316]], line = backs.map((o, i) => new Gait(0, V, 40 - 6 - o + 0, i ? o - backs[i - 1] : 0)); let along = 314 - d0, going = 1.35 * pace(0), near = 1e9, stood = line.map(() => 0), t = 0, passed = 0, touch = 1e9;
  for (let k = 0; along < 345 && t < 400; k++) { t += 1 / 30; going += (1.35 * pace(t, along) - going) * (1 - Math.exp(-1 / 24)); along += going / 30; if (k % 8 === 0) Gait.heed(line, over, along - 3, along + 20, going); for (const g of line) g.live(t);
    line.forEach((g, i) => { if (g.k < 0.1) stood[i] += 1 / 30; const off = g.at - 47.5; for (const q of [9, 13, 18]) near = Math.min(near, Math.hypot(off, along + q - 314)); if (i) touch = Math.min(touch, line[i - 1].at - g.at); }); }
  return { near, stood: Math.max(...stood), n: stood.filter((x) => x > 1).length, touch }; };
let bad = 0; const show = (what, l) => { const is = l.some((q) => q.near < 2.5 || q.stood > 60); bad += is; console.log(`${is ? "BAD " : "ok  "} ${what}: never nearer than ${Math.min(...l.map((q) => q.near)).toFixed(1)} m; the longest anybody stands ${Math.max(...l.map((q) => q.stood)).toFixed(0)} s, ${(l.reduce((a, q) => a + q.n, 0) / l.length).toFixed(1)} of 10 on average; to each other ${Math.min(...l.map((q) => q.touch)).toFixed(1)} m`); };
const D = Array.from({ length: 30 }, (_, i) => 60 + i * 9);
show("1x", D.map((d) => run(d, () => 1))); show("6x", D.map((d) => run(d, () => 6))); show("1x, then 6x", D.flatMap((d) => Array.from({ length: 25 }, (_, j) => run(d, (t, a) => (a > 314 - d + (j / 25) * d ? 6 : 1)))));
process.exit(bad ? 1 : 0);
