// Small tools for building meshes by rule: vectors, a seeded random, colours, a mesh under
// construction, and the two shapes everything grows from (a tapering tube along a curve, a limb).

import type { MeshData, MeshKind } from "./types";

export type V3 = [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** a + b*kb + c*kc: the usual way a point is built from a frame. */
export const along = (a: V3, b: V3, kb: number, c: V3 = [0, 0, 0], kc = 0, d: V3 = [0, 0, 0], kd = 0): V3 => [
  a[0] + b[0] * kb + c[0] * kc + d[0] * kd,
  a[1] + b[1] * kb + c[1] * kc + d[1] * kd,
  a[2] + b[2] * kb + c[2] * kc + d[2] * kd,
];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const UP: V3 = [0, 1, 0];

/** A seeded random in [0, 1). The same seed gives the same model. */
export function rng(seed: number): () => number {
  let a = (seed | 0) ^ 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hex = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
/** Lighter (k > 1) or darker (k < 1), keeping the hue. */
export const tone = (c: V3, k: number): V3 => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)];

export class Mesh {
  pos: number[] = [];
  col: number[] = [];
  nor: number[] = [];
  wnd: number[] = [];
  opn: number[] = [];
  idx: number[] = [];
  /** Points of strokes that stand for a spray of leaves (`stroke`), by their index. */
  cut = new Map<number, number>();
  /** Triangles (by where they begin in `idx`) that keep the way they are wound: of thin closed things (a blade of grass), whose light is not that of their sides but of what they grow from. */
  wound = new Set<number>();
  /** `aloft`: a thing in the air, with no ground under it to keep its leaves above. */
  constructor(
    public kind: MeshKind,
    public aloft = false,
  ) {}
  /** A vertex: place, colour, normal, wind weight, openness to the sky. Returns its index. */
  v(p: V3, c: V3, n: V3, wind = 0, open = 1): number {
    const i = this.pos.length / 3;
    // leaves lie on the ground; they do not go under it
    this.pos.push(p[0], this.kind === "foliage" && !this.aloft ? Math.max(0.03, p[1]) : p[1], p[2]);
    this.col.push(c[0], c[1], c[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.wnd.push(clamp(wind));
    this.opn.push(clamp(open));
    return i;
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, c, a, c, d);
  }
  /** A triangle that stands for a spray of leaves, from its foot (left, right) to its tip: whoever draws it may cut it into leaves near by. Its points must be its own. `id`: 0 to 62, which spray it is. */
  stroke(left: number, tip: number, right: number, id: number) {
    this.idx.push(left, tip, right);
    [left, tip, right].forEach((v, i) => this.cut.set(v, i + 1 + 4 * (Math.floor(id) % 63)));
  }
  get tris() {
    return this.idx.length / 3;
  }
  /** `facets`: work the normals out again from the triangles (smoothed), for a surface whose relief should catch the light. */
  done(facets = false): MeshData {
    if (facets) {
      const n = new Float64Array(this.pos.length);
      for (let t = 0; t < this.idx.length; t += 3) {
        const a = this.idx[t] * 3,
          b = this.idx[t + 1] * 3,
          c = this.idx[t + 2] * 3;
        const ux = this.pos[b] - this.pos[a],
          uy = this.pos[b + 1] - this.pos[a + 1],
          uz = this.pos[b + 2] - this.pos[a + 2],
          vx = this.pos[c] - this.pos[a],
          vy = this.pos[c + 1] - this.pos[a + 1],
          vz = this.pos[c + 2] - this.pos[a + 2];
        const x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        for (const i of [a, b, c]) {
          n[i] += x;
          n[i + 1] += y;
          n[i + 2] += z;
        }
      }
      for (let i = 0; i < n.length; i += 3) {
        // keep the side the builder meant: a tube's own normal points out
        const d = n[i] * this.nor[i] + n[i + 1] * this.nor[i + 1] + n[i + 2] * this.nor[i + 2],
          l = Math.hypot(n[i], n[i + 1], n[i + 2]) * (d < 0 ? -1 : 1);
        if (Math.abs(l) > 1e-12) {
          this.nor[i] = n[i] / l;
          this.nor[i + 1] = n[i + 1] / l;
          this.nor[i + 2] = n[i + 2] / l;
        }
      }
    }
    // every triangle is wound to face the way its normals point, so a renderer that tells front
    // from back by winding (and turns the normal round on backs) agrees with the model
    for (let t = 0; t < this.idx.length; t += 3) {
      if (this.wound.has(t)) continue;
      const a = this.idx[t] * 3,
        b = this.idx[t + 1] * 3,
        c = this.idx[t + 2] * 3;
      const ux = this.pos[b] - this.pos[a],
        uy = this.pos[b + 1] - this.pos[a + 1],
        uz = this.pos[b + 2] - this.pos[a + 2],
        vx = this.pos[c] - this.pos[a],
        vy = this.pos[c + 1] - this.pos[a + 1],
        vz = this.pos[c + 2] - this.pos[a + 2];
      const gx = uy * vz - uz * vy,
        gy = uz * vx - ux * vz,
        gz = ux * vy - uy * vx;
      const d = gx * (this.nor[a] + this.nor[b] + this.nor[c]) + gy * (this.nor[a + 1] + this.nor[b + 1] + this.nor[c + 1]) + gz * (this.nor[a + 2] + this.nor[b + 2] + this.nor[c + 2]);
      if (d < 0) {
        const k = this.idx[t + 1];
        this.idx[t + 1] = this.idx[t + 2];
        this.idx[t + 2] = k;
      }
    }
    return {
      positions: new Float32Array(this.pos),
      colors: new Float32Array(this.col),
      normals: new Float32Array(this.nor),
      indices: new Uint32Array(this.idx),
      wind: new Float32Array(this.wnd),
      open: new Float32Array(this.opn),
      ...(this.cut.size ? { cut: [...this.cut].reduce((a, [v, c]) => ((a[v] = c), a), new Uint8Array(this.pos.length / 3)) } : {}),
      kind: this.kind,
    };
  }
}

/** A limb: points along a curve with a radius and a wind weight at each. */
export type Limb = { p: V3[]; r: number[]; w: number[] };

/** The point, radius, wind weight and direction a fraction s (0 to 1) along a limb. */
export function at(l: Limb, s: number): { p: V3; r: number; w: number; t: V3 } {
  const n = l.p.length - 1,
    x = clamp(s) * n,
    i = Math.min(n - 1, Math.floor(x)),
    f = x - i;
  return {
    p: mix(l.p[i], l.p[i + 1], f),
    r: lerp(l.r[i], l.r[i + 1], f),
    w: lerp(l.w[i], l.w[i + 1], f),
    t: norm(sub(l.p[Math.min(n, i + 1)], l.p[i])),
  };
}
export function limbLength(l: Limb) {
  let s = 0;
  for (let i = 1; i < l.p.length; i++) s += len(sub(l.p[i], l.p[i - 1]));
  return s;
}

/**
 * A tapering tube along a limb, with smooth round normals. `colour(i, k, y)` gives the colour of
 * side k of ring i. A limb that ends thin is closed to a point; a thick end gets a flat cap.
 * `lobes` swells alternate sides of a ring (roots at a trunk's foot): lobes(i) is the swell, 0 for none.
 */
export function tube(
  m: Mesh,
  l: Limb,
  sides: number,
  colour: (i: number, k: number, p: V3) => V3,
  o: { open?: number; lobes?: (i: number) => number; capColour?: V3; capRim?: V3; capStart?: boolean; relief?: (i: number, k: number, p: V3) => number } = {},
) {
  const n = l.p.length;
  if (n < 2) return;
  // a frame carried along the curve without twisting
  let t0 = norm(sub(l.p[1], l.p[0]));
  let nx: V3 = norm(cross(t0, Math.abs(t0[1]) < 0.9 ? UP : [1, 0, 0]));
  const rings: number[][] = [];
  for (let i = 0; i < n; i++) {
    const t = norm(sub(l.p[Math.min(n - 1, i + 1)], l.p[Math.max(0, i - 1)]));
    // carry the frame: take out of nx what now lies along t
    nx = norm(sub(nx, mul(t, dot(nx, t))));
    const ny = cross(t, nx);
    const last = i === n - 1,
      point = last && l.r[i] < 0.02;
    const ring: number[] = [];
    if (point) {
      ring.push(m.v(l.p[i], colour(i, 0, l.p[i]), t, l.w[i], o.open ?? 1));
    } else
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2,
          dir = along([0, 0, 0], nx, Math.cos(a), ny, Math.sin(a)),
          swell = o.lobes ? 1 + o.lobes(i) * (k % 2 === 0 ? 1 : -0.35) : 1,
          p0 = along(l.p[i], dir, l.r[i] * swell),
          p = o.relief ? along(l.p[i], dir, l.r[i] * swell * o.relief(i, k, p0)) : p0;
        ring.push(m.v(p, colour(i, k, p0), dir, l.w[i], o.open ?? 1));
      }
    rings.push(ring);
    t0 = t;
  }
  for (let i = 0; i < n - 1; i++) {
    const a = rings[i],
      b = rings[i + 1];
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      if (b.length === 1) m.tri(a[k], a[k1], b[0]);
      else m.quad(a[k], a[k1], b[k1], b[k]);
    }
  }
  // flat ends: a cut or broken face, with its own colours (the heart, and the rim)
  const cap = (ring: number[], i: number, t: V3, flip: boolean) => {
    if (ring.length < 2) return;
    const cc = o.capColour ?? colour(i, 0, l.p[i]),
      c = m.v(l.p[i], cc, t, l.w[i], o.open ?? 1),
      rim = ring.map((v) => m.v([m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]], o.capRim ?? cc, t, l.w[i], o.open ?? 1));
    for (let k = 0; k < sides; k++) flip ? m.tri(rim[(k + 1) % sides], rim[k], c) : m.tri(rim[k], rim[(k + 1) % sides], c);
  };
  cap(rings[n - 1], n - 1, norm(sub(l.p[n - 1], l.p[n - 2])), false);
  if (o.capStart) cap(rings[0], 0, norm(sub(l.p[0], l.p[1])), true);
}

/** Bounds of some meshes: [min, max]. */
export function bounds(ms: MeshData[]): [V3, V3] {
  const lo: V3 = [1e9, 1e9, 1e9],
    hi: V3 = [-1e9, -1e9, -1e9];
  for (const m of ms)
    for (let i = 0; i < m.positions.length; i += 3)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], m.positions[i + k]);
        hi[k] = Math.max(hi[k], m.positions[i + k]);
      }
  return [lo, hi];
}
