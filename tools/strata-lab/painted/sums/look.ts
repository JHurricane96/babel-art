// @ts-nocheck (runs in Node, whose types this project does not have)
// The land of a day as one sees it from its road, light and shade and what kind of ground it is, no page and no graphics: for the shape of a country, in seconds.
//   [LANDS=new] npx tsx painted/sums/look.ts DAYS 20261225 OUT.png KM[:TURN[:UP]] ...      (TURN: degrees to the right of where the road goes, UP: m over it, 4.6)
//   (KM may be s3066: so many metres into the great canyon)
//   --plan=KM: from above instead, 2 km round that place, a line every 10 m, the road in red
import { execFileSync } from "node:child_process";
import { KIND } from "../../vista/common";
import { pointAt } from "../../vista/journey";
import { G, biomeAt, ground, groundKind } from "../../vista/land";
import { BIOMES } from "../../../../engine/strata/biomes";
import { metreOf } from "../road";
import { placed } from "../regions";
import { openDay } from "./opened";
const args = process.argv.slice(2), [dir, day, out, ...at] = args.filter((a) => !a.startsWith("--")), plan = args.find((a) => a.startsWith("--plan="))?.slice(7), { road: R } = openDay(dir, day), W = 720, H = 380, rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)),
  save = (img, w, h) => execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.frombytes('RGB',(int(sys.argv[1]),int(sys.argv[2])),sys.stdin.buffer.read()).save(sys.argv[3])", String(w), String(h), out], { input: img, maxBuffer: 1e9 });
/** A place on the road: kilometres of the day, or `s3066`: so many metres into the great canyon (as lands/canyon.ts tells them). */
const metreIn = (R, km) => { if (!/^s/.test(km)) return metreOf(R, +km * 1000); const o = placed("Great canyon", +km.slice(1), 0); let best = 1e9, at = 0; for (let m = 0; m < R.at[R.at.length - 1]; m += 5) { const [x, z] = pointAt(R.way, R.at, m), d = Math.hypot(x - o.x, z - o.z); if (d < best) (best = d), (at = m); } return at; };
const tint = (x, z, h, slope) => { const b = biomeAt(x, z), B = BIOMES[b], k = groundKind(x, z, h, slope, b)[0], sea = B?.name === "Sea cliffs"; return k === KIND.ROCK ? (sea ? [236, 231, 218] : [150, 140, 130]) : k === KIND.SAND ? rgb(B?.earth ?? "#d0b080") : k === KIND.SNOW ? [235, 240, 248] : rgb(B?.grass ?? "#80a050"); };
if (plan) {
  const [x0, z0] = pointAt(R.way, R.at, metreIn(R, plan)), n = 760, k = 2000 / n, h = new Float32Array(n * n), wet = new Uint8Array(n * n), img = Buffer.alloc(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; h[q] = ground(x0 + (i - n / 2) * k, z0 - (j - n / 2) * k); wet[q] = G.level > h[q] ? 1 : 0; }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, gx = (h[q + 1] - h[q - 1]) / (2 * k), gz = (h[q - n] - h[q + n]) / (2 * k), l = Math.hypot(gx, gz, 1), s = Math.max(0, (0.6 * -gx + 0.55 * -gz + 0.6) / l), line = !wet[q] && (Math.floor(h[q] / 10) !== Math.floor(h[q - 1] / 10) || Math.floor(h[q] / 10) !== Math.floor(h[q - n] / 10)), c = wet[q] ? [90, 160, 190] : tint(x0 + (i - n / 2) * k, z0 - (j - n / 2) * k, h[q], Math.hypot(gx, gz)); for (let a = 0; a < 3; a++) img[q * 3 + a] = Math.min(255, c[a] * (line ? 0.6 : 1) * (0.35 + 0.8 * s)); }
  for (const [x, z] of R.way) { const i = Math.round((x - x0) / k + n / 2), j = Math.round(n / 2 - (z - z0) / k); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (i + u >= 0 && j + v >= 0 && i + u < n && j + v < n) [220, 30, 30].forEach((c, a) => (img[((j + v) * n + i + u) * 3 + a] = c)); }
  save(img, n, n);
} else {
  const cols = Math.min(2, at.length), rows = Math.ceil(at.length / cols), img = Buffer.alloc(W * cols * H * rows * 3);
  at.forEach((spec, nth) => {
    const [, turn = 0, up = 4.6] = spec.split(":").map(Number), m = metreIn(R, spec.split(":")[0]), [ex, ez] = pointAt(R.way, R.at, m), [tx, tz] = pointAt(R.way, R.at, m + 60), yaw = Math.atan2(tx - ex, tz - ez) + (turn * Math.PI) / 180, eye = ground(ex, ez) + up, f = W / 2 / Math.tan(0.66), ox = (nth % cols) * W, oy = Math.floor(nth / cols) * H, put = (i, p, c) => c.forEach((v, a) => (img[((oy + p) * W * cols + ox + i) * 3 + a] = Math.max(0, Math.min(255, v))));
    for (let i = 0; i < W; i++) {
      const a = yaw + Math.atan((i - W / 2) / f), c = Math.cos(a - yaw), sx = Math.sin(a), sz = Math.cos(a); let y = H;
      for (let d = 1.5; d < 9000 && y > 0; d *= d < 400 ? 1.006 : 1.009) {
        const x = ex + (sx * d) / c, z = ez + (sz * d) / c; let h = ground(x, z); const wet = G.level > h; if (wet) h = G.level; const v = Math.round(H * 0.5 - ((h - eye) / d) * f); if (v >= y) continue;
        const e = Math.max(0.8, d * 0.004), hx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), hz = (ground(x, z + e) - ground(x, z - e)) / (2 * e), l = Math.hypot(hx, 1, hz), sun = Math.max(0, (hx * 0.55 + 0.6 - hz * 0.55) / l), C = wet ? [70, 150, 176] : tint(x, z, h, Math.hypot(hx, hz)).map((q) => q * (0.42 + 0.8 * sun)), air = 1 - Math.exp(-d / 4200);
        for (let p = Math.max(0, v); p < y; p++) put(i, p, C.map((q, k) => q * (1 - air) + [200, 216, 232][k] * air)); y = Math.max(0, v);
      }
      for (let p = 0; p < y; p++) put(i, p, [140, 176, 214].map((q, k) => q + (p / H) * [80, 56, 24][k]));
    }
  });
  save(img, W * cols, H * rows);
}
