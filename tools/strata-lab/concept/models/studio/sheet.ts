// Painted trees, shrubs and rocks side by side, near, middle and far, drawn in Node (no browser): are they one thing?
// It measures it too: triangles, how much of each outline the next shares, how much their colour differs.
//
// With no picture ("") and no names it checks them all; `trees`, `shrubs`, `rocks` and `ground` name all of each.
//
//   npx tsx tools/strata-lab/concept/models/studio/sheet.ts OUT.png oak pine boulder-granite [--seeds=0,1,2,3,4,5] [--px=260] [--sun=215,32] [--far]
//
// Every picture is drawn at the same size, so the far tree is seen far nearer than it ever is; `--far` draws
// each at the size it has on a screen 1080 high at 25, 90 and 260 m instead.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { GROWN, PAINTED } from "../painted-kinds";
import { PAINT_BUDGET, loose, plan } from "../painted";
import { GROUND, groundBudget } from "../painted-ground";
import { ROCKS, rockBudget } from "../painted-rocks";
import { SHRUBS, shrubBudget } from "../painted-shrubs";
import { bounds, clamp, cross, dot, norm, type V3 } from "../mesh";
import type { MeshData } from "../types";

const args = process.argv.slice(2),
  opt = (k: string, d: string) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d,
  [out, ...names] = args.filter((a) => !a.startsWith("--")),
  seeds = opt("seeds", "0,1,2,3,4,5").split(",").map(Number),
  PX = +opt("px", "260"),
  SIZED = args.includes("--far"),
  [az, el] = opt("sun", "215,32").split(",").map((v) => (+v * Math.PI) / 180),
  SUN: V3 = [Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)],
  ALL: Record<string, string[]> = { trees: Object.keys(PAINTED), rocks: Object.keys(ROCKS), shrubs: Object.keys(SHRUBS), ground: Object.keys(GROUND) },
  kinds = names.length ? names.flatMap((n) => ALL[n] ?? [n]) : Object.values(ALL).flat(),
  lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** One tree seen level from azimuth `turn`: colour (linear) and cover. */
function shot(ms: MeshData[], w: number, h: number, ppm: number, turn: number) {
  const z = new Float32Array(w * h).fill(-1e9),
    rgb = new Float32Array(w * h * 3),
    f: V3 = [Math.sin(turn), 0, Math.cos(turn)],
    r = norm(cross([0, 1, 0], f)),
    // the sun keeps its place by the eye
    sun: V3 = [r[0] * SUN[0] + f[0] * SUN[2], SUN[1], r[2] * SUN[0] + f[2] * SUN[2]];
  for (const m of ms) {
    const P = m.positions,
      N = m.normals!,
      n = P.length / 3,
      sx = new Float32Array(n),
      sy = new Float32Array(n),
      sz = new Float32Array(n),
      c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const p: V3 = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
        nn: V3 = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]],
        o = m.open?.[i] ?? 1,
        dl = m.kind === "foliage" ? clamp(dot(nn, sun) * 0.85 + 0.15) + 0.28 * clamp(-dot(nn, sun)) : clamp(dot(nn, sun)),
        amb = (0.24 + 0.16 * nn[1]) * (0.3 + 0.7 * o);
      (sx[i] = w / 2 + dot(p, r) * ppm), (sy[i] = h - 6 - p[1] * ppm), (sz[i] = dot(p, f));
      for (let e = 0; e < 3; e++) c[i * 3 + e] = lin(m.colors[i * 3 + e]) * (dl * [2.1, 1.85, 1.45][e] * (0.45 + 0.55 * o) + amb * [0.85, 1, 1.3][e]);
    }
    const I = m.indices!;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [I[t], I[t + 1], I[t + 2]],
        A = (sx[b] - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (sy[b] - sy[a]);
      if (Math.abs(A) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[d]))),
        x1 = Math.min(w - 1, Math.ceil(Math.max(sx[a], sx[b], sx[d]))),
        y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[d]))),
        y1 = Math.min(h - 1, Math.ceil(Math.max(sy[a], sy[b], sy[d])));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const X = x + 0.5,
            Y = y + 0.5,
            wb = ((X - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (Y - sy[a])) / A,
            wd = ((sx[b] - sx[a]) * (Y - sy[a]) - (X - sx[a]) * (sy[b] - sy[a])) / A,
            wa = 1 - wb - wd;
          if (wa < 0 || wb < 0 || wd < 0) continue;
          const zz = wa * sz[a] + wb * sz[b] + wd * sz[d],
            i = y * w + x;
          if (zz <= z[i]) continue;
          z[i] = zz;
          for (let e = 0; e < 3; e++) rgb[i * 3 + e] = wa * c[a * 3 + e] + wb * c[b * 3 + e] + wd * c[d * 3 + e];
        }
    }
  }
  return { z, rgb };
}
const cols = SIZED ? 3 : 3,
  CW = PX,
  CH = Math.round(PX * 1.05),
  W = CW * cols * Math.min(seeds.length, 2),
  rows = Math.ceil(seeds.length / 2) * kinds.length,
  H = CH * rows,
  img = new Uint8Array(W * H * 3);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const v = (y % CH) / CH,
      sky = v < 0.97 ? [168 + 30 * v, 182 + 18 * v, 192] : [120, 112, 72];
    for (let e = 0; e < 3; e++) img[(y * W + x) * 3 + e] = sky[e];
  }
/** A 200 by 200 mask, each of its places spread by 4. */
const grown = (m: Float32Array | Uint8Array): Uint8Array => {
  const go = (s: ArrayLike<number>, dx: number, dy: number) => {
    const o = new Uint8Array(40000);
    for (let i = 0; i < 40000; i++)
      if (s[i])
        for (let k = -4; k <= 4; k++) {
          const x = (i % 200) + k * dx,
            y = Math.floor(i / 200) + k * dy;
          if (x >= 0 && y >= 0 && x < 200 && y < 200) o[y * 200 + x] = 1;
        }
    return o;
  };
  return go(go(m, 1, 0), 0, 1);
};
let bad = 0;
console.log("kind   seed   h     triangles far/mid/near      outline shared mid/near far/mid   tone far mid near    cover far mid (near 1)   ms");
kinds.forEach((name, ki) =>
  seeds.forEach((seed, si) => {
    const t0 = performance.now(),
      made = [0, 1, 2].map((detail) => [(PAINTED[name] ?? SHRUBS[name] ?? ROCKS[name] ?? GROUND[name])(seed, { detail })].flat() as MeshData[]),
      ms = performance.now() - t0,
      tris = made.map((m) => m.reduce((s, d) => s + d.indices!.length / 3, 0)),
      [lo, hi] = bounds(made[2]),
      across = 2 * Math.max(-lo[0], hi[0], -lo[2], hi[2]),
      ppm = Math.min((CH - 14) / hi[1], (CW - 8) / across);
    // outlines from four sides
    const iou = [0, 0],
      mean = [0, 0, 0],
      fill = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const s = made.map((m) => shot(m, 200, 200, Math.min(190 / hi[1], 196 / across), (k * Math.PI) / 4)),
        on = s.map((q) => q.z.map((v) => (v > -1e8 ? 1 : 0)));
      for (const [j, [a, b]] of ([[1, 2], [0, 1]] as const).entries()) {
        // how much of each lies within a hand of the other (a fiftieth of the picture)
        let ok = 0,
          all = 0;
        const near = [on[a], on[b]].map(grown);
        for (let i = 0; i < on[0].length; i++) (all += on[a][i] + on[b][i]), (ok += (on[a][i] & near[1][i]) + (on[b][i] & near[0][i]));
        iou[j] += ok / all / 4;
      }
      s.forEach((q, j) => {
        let v = 0,
          n = 0;
        for (let i = 0; i < on[j].length; i++) if (on[j][i]) fill[j]++, (v += q.rgb[i * 3 + 1]), n++;
        mean[j] += srgb(v / n) / 4;
      });
    }
    const most = GROUND[name] ? groundBudget(name) : ROCKS[name] ? [0, 1, 2].map((d) => rockBudget(name.split("-")[0], d)) : SHRUBS[name] ? shrubBudget(name) : PAINT_BUDGET,
      floats = GROWN[name] ? loose(plan(...GROWN[name], seed)).length : 0,
      faults = [...tris.map((t, j) => (t > most[j] ? `over ${most[j]}` : "")), iou[0] < 0.95 ? "near and middle differ" : "", iou[1] < 0.88 ? "middle and far differ" : "", !(Math.max(...mean) - Math.min(...mean) <= 0.07) ? "tones differ" : "", Math.abs(fill[0] / fill[2] - 1) > 0.2 || Math.abs(fill[1] / fill[2] - 1) > 0.13 ? "one is thinner" : "", floats ? `${floats} masses float` : ""].filter(Boolean);
    bad += faults.length;
    console.log(`${name.padEnd(8)} ${seed}  ${hi[1].toFixed(1).padStart(5)}   ${tris.map((t) => String(t).padStart(5)).join(" ")}        ${iou.map((v) => v.toFixed(2)).join("   ")}      ${mean.map((v) => v.toFixed(3)).join(" ")}   ${(fill[0] / fill[2]).toFixed(2)} ${(fill[1] / fill[2]).toFixed(2)}   ${ms.toFixed(0)}  ${faults.join("; ")}`);
    // the picture: near, middle, far, drawn twice the size and shrunk
    [2, 1, 0].forEach((d, j) => {
      const p = SIZED ? 1080 / (2 * [260, 90, 25][d] * Math.tan(0.3927)) : ppm,
        q = shot(made[d], CW * 2, CH * 2, p * 2, 0.5),
        X0 = ((si % 2) * cols + j) * CW,
        Y0 = (ki * Math.ceil(seeds.length / 2) + Math.floor(si / 2)) * CH;
      for (let y = 0; y < CH; y++)
        for (let x = 0; x < CW; x++) {
          const at = ((Y0 + y) * W + X0 + x) * 3,
            sum = [0, 0, 0];
          for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const i = (y * 2 + b) * CW * 2 + x * 2 + a;
            for (let e = 0; e < 3; e++) sum[e] += q.z[i] > -1e8 ? srgb(clamp(q.rgb[i * 3 + e])) * 255 : img[at + e];
          }
          for (let e = 0; e < 3; e++) img[at + e] = sum[e] / 4;
        }
    });
  }),
);
const raw = Buffer.alloc(H * (W * 3 + 1));
for (let y = 0; y < H; y++) raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1);
const crcT = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  }),
  crc = (b: Buffer) => (b.reduce((c, v) => crcT[(c ^ v) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0,
  chunk = (t: string, d: Buffer) => {
    const b = Buffer.concat([Buffer.from(t), d]),
      o = Buffer.alloc(b.length + 8);
    o.writeUInt32BE(d.length), b.copy(o, 4), o.writeUInt32BE(crc(b), b.length + 4);
    return o;
  },
  head = Buffer.alloc(13);
head.writeUInt32BE(W), head.writeUInt32BE(H, 4), head.set([8, 2, 0, 0, 0], 8);
if (out) writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log(bad ? `${bad} faults` : "all one tree at every distance, all within their triangles");
process.exit(bad ? 1 : 0);
