// @ts-nocheck (runs in Node, whose types this project does not have)
// The day's climb from above, light and shade, a point a metre, with a line every 10 m of height: is it a path? In seconds, with no page.   npx tsx painted/sums/plan.ts DAYS 20261225 OUT.png
import { execFileSync } from "node:child_process";
import { ground, land } from "../../vista/land";
import { cumulativeOf } from "../../vista/journey";
import { openDay } from "./opened";
const [dir, day, out] = process.argv.slice(2), { road: R } = openDay(dir, day), c = land().climbs[Number(process.argv[5] ?? 0)], P = c.path, m = 60,
  x0 = Math.min(...P.map((p) => p[0])) - m, x1 = Math.max(...P.map((p) => p[0])) + m, z0 = Math.min(...P.map((p) => p[1])) - m, z1 = Math.max(...P.map((p) => p[1])) + m, k = Math.max(0.5, Math.max(x1 - x0, z1 - z0) / 1100), W = Math.ceil((x1 - x0) / k), H = Math.ceil((z1 - z0) / k), H0 = new Float32Array(W * H), img = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) H0[j * W + i] = ground(x0 + i * k, z1 - j * k);
for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i, gx = (H0[q + 1] - H0[q - 1]) / (2 * k), gz = (H0[q + W] - H0[q - W]) / (2 * k), l = Math.hypot(gx, gz, 1), s = Math.max(0, (0.6 * -gx + 0.55 * -gz + 0.6) / l), line = Math.floor(H0[q] / 10) !== Math.floor(H0[q - 1] / 10) || Math.floor(H0[q] / 10) !== Math.floor(H0[q - W] / 10); for (let a = 0; a < 3; a++) img[q * 3 + a] = Math.min(255, (line ? 150 : 235) * (0.25 + 0.8 * s) * [1, 0.98, 0.92][a]); }
const dot = (x, z, r, col) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const i = Math.round((x - x0) / k) + u, j = Math.round((z1 - z) / k) + v; if (u * u + v * v <= r * r && i >= 0 && j >= 0 && i < W && j < H) col.forEach((h, a) => (img[(j * W + i) * 3 + a] = h)); } };
for (const [x, z] of R.way) dot(x, z, 1, [40, 90, 200]);
P.forEach((p, i) => dot(p[0], p[1], 1, i <= c.top ? [200, 30, 30] : [230, 140, 20])); dot(P[c.top][0], P[c.top][1], 5, [0, 0, 0]); for (let r = 0; r < 40; r++) dot(P[c.top][0] + Math.sin(c.az) * r, P[c.top][1] + Math.cos(c.az) * r, 1, [0, 0, 0]);
execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.frombytes('RGB',(int(sys.argv[1]),int(sys.argv[2])),sys.stdin.buffer.read()).save(sys.argv[3])", String(W), String(H), out], { input: img, maxBuffer: 1e9 });
const at = cumulativeOf(P.map((p) => [p[0], p[1]])); console.log(`${W} x ${H}, ${k.toFixed(2)} m a point; climb ${at.at(-1).toFixed(0)} m; steepest pieces: ${P.map((p, i) => [i ? Math.abs(p[2] - P[i - 1][2]) / (at[i] - at[i - 1]) : 0, i]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([s, i]) => `${s.toFixed(2)} at ${at[i].toFixed(0)}`).join(", ")}`);
