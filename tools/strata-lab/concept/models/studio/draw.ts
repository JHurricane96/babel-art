// Meshes drawn in Node, with no browser: for the sheets (sheet.ts, poses.ts).
import { deflateSync } from "node:zlib";
import { clamp, cross, dot, norm, type V3 } from "../mesh";
import { SPRAYS, sprayAt } from "../sprays";
import type { MeshData } from "../types";

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** A thing seen from azimuth `turn`, level or from `down` radians above it, its foot at the bottom middle: colour (linear) and cover. */
export function shot(ms: MeshData[], w: number, h: number, ppm: number, turn: number, SUN: V3, down = 0) {
  const z = new Float32Array(w * h).fill(-1e9),
    rgb = new Float32Array(w * h * 3),
    f: V3 = [Math.sin(turn), 0, Math.cos(turn)],
    r = norm(cross([0, 1, 0], f)),
    // where the eye is, and what is up to it
    eye: V3 = [f[0] * Math.cos(down), Math.sin(down), f[2] * Math.cos(down)],
    up: V3 = [-f[0] * Math.sin(down), Math.cos(down), -f[2] * Math.sin(down)],
    foot = h - 6 - (down ? 0.36 * h : 0),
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
      (sx[i] = w / 2 + dot(p, r) * ppm), (sy[i] = foot - dot(p, up) * ppm), (sz[i] = dot(p, eye));
      for (let e = 0; e < 3; e++) c[i * 3 + e] = lin(m.colors[i * 3 + e]) * (dl * [2.1, 1.85, 1.45][e] * (0.45 + 0.55 * o) + amb * [0.85, 1, 1.3][e]);
    }
    const I = m.indices!;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [I[t], I[t + 1], I[t + 2]],
        A = (sx[b] - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (sy[b] - sy[a]);
      if (Math.abs(A) < 1e-6) continue;
      // (a spray is cut into its leaves, as the page does near by and in the middle distance)
      const cut = m.cut?.[a] ? [a, b, d].map((i) => m.cut![i] & 3) : undefined,
        tip = cut?.indexOf(2) ?? 0,
        right = cut?.indexOf(3) ?? 0;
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
          let light = 1;
          if (cut) {
            const g = [wa, wb, wd],
              [inside, l] = sprayAt((m.cut![a] >> 2) % SPRAYS, 0.5 + 0.5 * (g[right] - g[3 - tip - right]), g[tip]);
            if (inside < 0) continue;
            light = l;
          }
          z[i] = zz;
          for (let e = 0; e < 3; e++) rgb[i * 3 + e] = light * (wa * c[a * 3 + e] + wb * c[b * 3 + e] + wd * c[d * 3 + e]);
        }
    }
  }
  return { z, rgb };
}
/** Red, green, blue bytes as a PNG. */
export function png(img: Uint8Array, W: number, H: number): Buffer {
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
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
