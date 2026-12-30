// Tools for this picture: a growable mesh, leaves in clumps, and a sculptor (soft shapes joined by
// distance, meshed with surface nets) for anything that lives or was carved.
import { type V3, add, along, clamp, cross, dot, len, lerp, mix, mul, norm, rng, smooth, sub, hex } from "../../../models/mesh";
import type { MeshData, MeshKind } from "../../../models/types";
import { vnoise } from "../../../../vista/common";
export { type V3, add, along, clamp, cross, dot, len, lerp, mix, mul, norm, rng, smooth, sub, hex, vnoise };
export type { MeshData };
export type Rnd = () => number;

export const TAU = Math.PI * 2;
export const col = (c: V3 | string): V3 => (typeof c === "string" ? hex(c) : c);
/** Mottled, in 3D. */
export const n3 = (p: V3, f: number, s = 1) => (vnoise(p[0] * f + p[1] * f * 0.37, p[2] * f - p[1] * f * 0.21, s) + vnoise(p[1] * f + 11.3, (p[0] - p[2]) * f * 0.7 + 3.1, s + 5)) / 2;
export const jit = (r: Rnd, k: number) => (r() - 0.5) * 2 * k;
export const pick = <T>(r: Rnd, a: T[]): T => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
/** A colour some way along a ramp. */
export function ramp(cs: V3[], t: number): V3 {
  const x = clamp(t) * (cs.length - 1),
    i = Math.min(cs.length - 2, Math.floor(x));
  return cs.length === 1 ? cs[0] : mix(cs[i], cs[i + 1], x - i);
}

export class Buf {
  p = new Float32Array(3 * 1024);
  c = new Float32Array(3 * 1024);
  n = new Float32Array(3 * 1024);
  o = new Float32Array(1024);
  ix = new Uint32Array(4096);
  nv = 0;
  ni = 0;
  constructor(public kind: MeshKind | "beam" = "solid") {}
  v(p: V3, c: V3, n: V3, open = 1) {
    if (this.nv === this.o.length) {
      const g = (a: Float32Array<ArrayBuffer>) => {
        const b = new Float32Array(a.length * 2);
        b.set(a);
        return b;
      };
      this.p = g(this.p);
      this.c = g(this.c);
      this.n = g(this.n);
      this.o = g(this.o);
    }
    const i = this.nv++,
      k = i * 3;
    this.p[k] = p[0];
    this.p[k + 1] = p[1];
    this.p[k + 2] = p[2];
    this.c[k] = clamp(c[0]);
    this.c[k + 1] = clamp(c[1]);
    this.c[k + 2] = clamp(c[2]);
    this.n[k] = n[0];
    this.n[k + 1] = n[1];
    this.n[k + 2] = n[2];
    this.o[i] = open;
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.ni + 3 > this.ix.length) {
      const b2 = new Uint32Array(this.ix.length * 2);
      b2.set(this.ix);
      this.ix = b2;
    }
    this.ix[this.ni++] = a;
    this.ix[this.ni++] = b;
    this.ix[this.ni++] = c;
  }
  quad(a: number, b: number, c: number, d: number) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  /** A flat face with its own corners. */
  face(ps: V3[], c: V3, flip = false) {
    let n = norm(cross(sub(ps[1], ps[0]), sub(ps[2], ps[0])));
    if (flip) n = mul(n, -1);
    const i = ps.map((p) => this.v(p, c, n));
    for (let k = 2; k < i.length; k++) this.tri(i[0], i[k - 1], i[k]);
  }
  done(): MeshData {
    // wound to face the way the normals point
    const { p, n, ix } = this;
    for (let t = 0; t < this.ni; t += 3) {
      const a = ix[t] * 3,
        b = ix[t + 1] * 3,
        c = ix[t + 2] * 3,
        ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2];
      if ((uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) {
        const k = ix[t + 1];
        ix[t + 1] = ix[t + 2];
        ix[t + 2] = k;
      }
    }
    return { positions: p.slice(0, this.nv * 3), colors: this.c.slice(0, this.nv * 3), normals: n.slice(0, this.nv * 3), indices: ix.slice(0, this.ni), open: this.o.slice(0, this.nv), kind: this.kind as MeshKind };
  }
}

/** A smooth curve through points, `n` points per span. */
export function curve(ps: V3[], n = 6): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const a = ps[Math.max(0, i - 1)],
      b = ps[i],
      c = ps[i + 1],
      d = ps[Math.min(ps.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        q = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([q(0), q(1), q(2)]);
    }
  }
  out.push(ps[ps.length - 1]);
  return out;
}
/** The same for numbers. */
export function curve1(rs: number[], n = 6): number[] {
  return curve(
    rs.map((r) => [r, 0, 0] as V3),
    n,
  ).map((p) => Math.max(0.001, p[0]));
}

/** A limb along points; `c(t, a, p)`: colour by the way along (0-1), round (0-1) and place. */
export function pipe(b: Buf, ps: V3[], rs: number[], sides: number, c: (t: number, a: number, p: V3, n: V3) => V3, o: { relief?: (t: number, a: number, p: V3) => number; cap?: V3; open?: number } = {}) {
  let nx: V3 | null = null,
    last: number[] = [];
  const N = ps.length;
  for (let i = 0; i < N; i++) {
    const t = norm(sub(ps[Math.min(N - 1, i + 1)], ps[Math.max(0, i - 1)]));
    nx ??= norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    nx = norm(sub(nx, mul(t, dot(nx, t))));
    const ny = cross(t, nx),
      ring: number[] = [],
      f = i / (N - 1);
    const rad = (k: number) => {
      const a = (k / sides) * TAU,
        d = along([0, 0, 0], nx!, Math.cos(a), ny, Math.sin(a)),
        q = along(ps[i], d, rs[i]);
      return { d, r: rs[i] * (o.relief ? o.relief(f, (k % sides) / sides, q) : 1) };
    };
    for (let k = 0; k < sides; k++) {
      const { d, r } = rad(k);
      let n = d;
      if (o.relief) {
        const r0 = rad(k - 1 < 0 ? sides - 1 : k - 1).r,
          r1 = rad(k + 1).r,
          e = cross(t, d);
        n = norm(along(d, e, -(r1 - r0) / ((2 * TAU * Math.max(0.01, rs[i])) / sides)));
      }
      const p = along(ps[i], d, r);
      ring.push(b.v(p, c(f, k / sides, p, n), n, o.open ?? 1));
    }
    if (i) for (let k = 0; k < sides; k++) b.quad(last[k], last[(k + 1) % sides], ring[(k + 1) % sides], ring[k]);
    last = ring;
  }
  if (o.cap) {
    const t = norm(sub(ps[N - 1], ps[N - 2])),
      m = b.v(ps[N - 1], o.cap, t),
      rim = last.map((v) => b.v([b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2]], o.cap!, t));
    for (let k = 0; k < sides; k++) b.tri(m, rim[k], rim[(k + 1) % sides]);
  }
}
/** A box by its middle and half sizes, with its own axes. */
export function box(b: Buf, c: V3, h: V3, colour: V3, ax: V3 = [1, 0, 0], ay: V3 = [0, 1, 0]) {
  const az = cross(ax, ay),
    P = (x: number, y: number, z: number) => along(c, ax, x * h[0], ay, y * h[1], az, z * h[2]);
  for (const [d, u, w] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const)
    for (const s of [-1, 1]) {
      const q = (a: number, e: number) => {
        const k: V3 = [0, 0, 0];
        k[d] = s;
        k[u] = a;
        k[w] = e;
        return P(k[0], k[1], k[2]);
      };
      b.face([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], colour, s < 0);
    }
}
export function yaw(a: number): [V3, V3] {
  return [
    [Math.cos(a), 0, -Math.sin(a)],
    [Math.sin(a), 0, Math.cos(a)],
  ];
}
export function ball(b: Buf, c: V3, r: V3 | number, colour: V3 | ((n: V3) => V3), seg = 10, open = 1) {
  const R: V3 = typeof r === "number" ? [r, r, r] : r,
    rows = Math.max(4, Math.round(seg * 0.6));
  let last: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const th = (j / rows) * Math.PI,
      ring: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU,
        d: V3 = [Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)],
        n = norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]);
      ring.push(b.v([c[0] + d[0] * R[0], c[1] + d[1] * R[1], c[2] + d[2] * R[2]], typeof colour === "function" ? colour(d) : colour, n, open));
    }
    if (j) for (let i = 0; i < seg; i++) b.quad(last[i], last[i + 1], ring[i + 1], ring[i]);
    last = ring;
  }
}
/** A shape turned on a wheel: [radius, height] from the bottom up. */
export function lathe(b: Buf, c: V3, prof: [number, number][], seg: number, colour: (t: number, a: number) => V3, wob = (_a: number, _t: number) => 1) {
  let last: number[] = [];
  prof.forEach(([r, y], j) => {
    const q = prof[Math.min(prof.length - 1, j + 1)],
      o = prof[Math.max(0, j - 1)],
      dr = q[0] - o[0],
      dy = q[1] - o[1],
      l = Math.hypot(dr, dy) || 1,
      ring: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU,
        w = wob(a, j / (prof.length - 1));
      ring.push(b.v([c[0] + Math.cos(a) * r * w, c[1] + y, c[2] + Math.sin(a) * r * w], colour(j / (prof.length - 1), i / seg), [(Math.cos(a) * dy) / l, -dr / l, (Math.sin(a) * dy) / l]));
    }
    if (j) for (let i = 0; i < seg; i++) b.quad(last[i], last[i + 1], ring[i + 1], ring[i]);
    last = ring;
  });
}

// ---- leaves

/** One leaf: a folded lozenge from p along d. */
export function leaf(b: Buf, p: V3, d: V3, n: V3, l: number, w: number, c: V3, open = 1, tip = 1.1) {
  let s = cross(d, n);
  const sl = len(s);
  s = sl < 1e-3 ? [1, 0, 0] : mul(s, 1 / sl);
  const m = along(p, d, l * 0.45, n, -w * 0.12),
    a = b.v(p, mul(c, 0.86), n, open),
    q = b.v(along(m, s, w * 0.5), c, n, open),
    e = b.v(along(p, d, l, n, -l * 0.12), mul(c, tip), n, open),
    f = b.v(along(m, s, -w * 0.5), c, n, open);
  b.tri(a, q, e);
  b.tri(a, e, f);
}
export type Puff = { c: V3; r: V3; k?: number; cs?: V3[] };
export type Foliage = {
  cs: V3[]; // dark and low to light and high
  leaf: number; // length
  slim?: number; // width over length
  per: number; // leaves per square metre of shell
  droop?: number;
  core?: number; // 0 none; the dark inside
  up?: number;
};
/** Clumps of leaves that take the light as one crown. */
export function clumps(b: Buf, puffs: Puff[], f: Foliage, r: Rnd) {
  let lo = 1e9,
    hi = -1e9,
    mx = 0,
    mz = 0;
  for (const p of puffs) {
    lo = Math.min(lo, p.c[1] - p.r[1]);
    hi = Math.max(hi, p.c[1] + p.r[1]);
    mx += p.c[0] / puffs.length;
    mz += p.c[2] / puffs.length;
  }
  let R = 0.5;
  for (const p of puffs) R = Math.max(R, Math.hypot(p.c[0] - mx, p.c[2] - mz) + p.r[0]);
  const mid: V3 = [mx, lerp(lo, hi, 0.35), mz],
    H = Math.max(0.5, (hi - lo) / 2);
  const out = (q: V3): V3 => norm([(q[0] - mid[0]) / R, (q[1] - mid[1]) / H, (q[2] - mid[2]) / R]);
  for (const pf of puffs) {
    const cs = pf.cs ?? f.cs,
      hue = jit(r, 0.12),
      ls = r() * 90,
      lump = (d: V3) => 0.62 + 0.76 * n3([d[0] + ls, d[1] * 1.2, d[2] - ls], 1.55, 6);
    if (f.core ?? 0.7) {
      const k = f.core ?? 0.7;
      const start = b.nv;
      ball(b, pf.c, [pf.r[0] * k, pf.r[1] * k, pf.r[2] * k], (n) => mul(ramp(cs, 0.2 + 0.32 * n[1] + hue), 0.94), 9, 0.7);
      for (let i = start; i < b.nv; i++) {
        const e = [0, 1, 2].map((j) => b.p[i * 3 + j] - pf.c[j]) as V3,
          w = lump(norm([e[0] / pf.r[0], e[1] / pf.r[1], e[2] / pf.r[2]]));
        for (let j = 0; j < 3; j++) b.p[i * 3 + j] = pf.c[j] + e[j] * w;
      }
    }
    const area = 4 * Math.PI * ((pf.r[0] * pf.r[1] + pf.r[0] * pf.r[2] + pf.r[1] * pf.r[2]) / 3),
      n = Math.ceil(area * f.per * (pf.k ?? 1));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * r() ** 1.12,
        a = r() * TAU,
        h = Math.sqrt(Math.max(0, 1 - y * y)),
        d: V3 = [h * Math.cos(a), y, h * Math.sin(a)],
        s0 = 0.7 + 0.36 * Math.sqrt(r()) + (r() < 0.06 ? 0.18 * r() : 0),
        s = s0 * lump(d),
        p: V3 = [pf.c[0] + d[0] * pf.r[0] * s, pf.c[1] + d[1] * pf.r[1] * s, pf.c[2] + d[2] * pf.r[2] * s],
        o = out(p),
        nn = norm([d[0] * 0.62 + o[0] * 0.5 + jit(r, 0.22), d[1] * 0.62 + o[1] * 0.5 + (f.up ?? 0.15) + jit(r, 0.22), d[2] * 0.62 + o[2] * 0.5 + jit(r, 0.22)]),
        dir = norm([d[0] * 0.8 + jit(r, 0.8), d[1] * 0.3 + jit(r, 0.6) - (f.droop ?? 0.35), d[2] * 0.8 + jit(r, 0.8)]),
        tall = (p[1] - lo) / (hi - lo + 1e-3),
        t = 0.28 + 0.34 * d[1] + 0.22 * tall + (s0 - 0.85) * 0.9 + jit(r, 0.2) + hue,
        L = f.leaf * (0.7 + 0.6 * r());
      leaf(b, p, dir, nn, L, L * (f.slim ?? 0.62), ramp(cs, t), clamp(0.42 + 0.34 * d[1] + 0.25 * tall + (s0 - 0.8)), 1.08);
    }
  }
}
/** A hanging string of leaves. */
export function strand(b: Buf, p: V3, L: number, n: V3, cs: V3[], r: Rnd, lf = 0.16, step = 0.09, slim = 0.35, sway: V3 = [0, 0, 0]) {
  const a0 = r() * TAU;
  for (let y = 0; y < L; y += step * (0.8 + 0.4 * r())) {
    const t = y / L,
      q: V3 = [p[0] + sway[0] * t * t * L + jit(r, 0.02), p[1] - y, p[2] + sway[2] * t * t * L + jit(r, 0.02)],
      a = a0 + y * 9 + jit(r, 0.6);
    const d = norm([Math.cos(a) * 0.55, -1, Math.sin(a) * 0.55]);
    leaf(b, q, d, norm([n[0] + Math.cos(a) * 0.3, n[1] + 0.25, n[2] + Math.sin(a) * 0.3]), lf * (1.1 - 0.4 * t), lf * slim, ramp(cs, 0.35 + 0.5 * t + jit(r, 0.2)), 0.75 + 0.25 * t);
  }
}

// ---- the sculptor

export type Prim = { d: (x: number, y: number, z: number) => number; k: number; c: V3; cut?: boolean };
/** Shapes joined softly, in order; `k` is how far each melts into what is there. */
export class Clay {
  ps: Prim[] = [];
  /** From a to b with a radius at each. */
  cone(a: V3, b: V3, ra: number, rb: number, c: V3 | string, k = 0) {
    const [ax, ay, az] = a,
      bx = b[0] - ax,
      by = b[1] - ay,
      bz = b[2] - az,
      q = 1 / Math.max(1e-9, bx * bx + by * by + bz * bz);
    this.ps.push({
      k,
      c: col(c),
      d: (x, y, z) => {
        const px = x - ax,
          py = y - ay,
          pz = z - az,
          h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) * q)),
          dx = px - bx * h,
          dy = py - by * h,
          dz = pz - bz * h;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
      },
    });
    return this;
  }
  /** Cones through a list of points: the first melts in by k, the rest into each other. */
  chain(ps: V3[], rs: number[], c: V3 | string, k = 0, inner = 0.05) {
    for (let i = 1; i < ps.length; i++) this.cone(ps[i - 1], ps[i], rs[i - 1], rs[i], c, i === 1 ? k : inner);
    return this;
  }
  egg(c0: V3, r: V3 | number, c: V3 | string, k = 0, ax: V3 = [1, 0, 0], ay: V3 = [0, 1, 0]) {
    const [rx, ry, rz] = typeof r === "number" ? [r, r, r] : r,
      az = cross(ax, ay);
    this.ps.push({
      k,
      c: col(c),
      d: (x, y, z) => {
        const px = x - c0[0],
          py = y - c0[1],
          pz = z - c0[2],
          u = (px * ax[0] + py * ax[1] + pz * ax[2]) / rx,
          v = (px * ay[0] + py * ay[1] + pz * ay[2]) / ry,
          w = (px * az[0] + py * az[1] + pz * az[2]) / rz,
          k0 = Math.sqrt(u * u + v * v + w * w),
          k1 = Math.sqrt((u * u) / (rx * rx) + (v * v) / (ry * ry) + (w * w) / (rz * rz));
        return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
      },
    });
    return this;
  }
  cut() {
    this.ps[this.ps.length - 1].cut = true;
    return this;
  }
  at(x: number, y: number, z: number) {
    let d = 1e9;
    for (const p of this.ps) {
      const e = p.d(x, y, z),
        k = p.k;
      if (p.cut) {
        const h = k > 0 ? Math.max(k - Math.abs(d + e), 0) / k : 0;
        d = Math.max(d, -e) + h * h * k * 0.25;
      } else if (k > 0) {
        const h = Math.max(k - Math.abs(d - e), 0) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      } else d = Math.min(d, e);
    }
    return d;
  }
  /** The colour of the nearest shape (soft where shapes with a big k meet). */
  colour(x: number, y: number, z: number): V3 {
    let d = 1e9,
      c: V3 = [1, 1, 1];
    for (const p of this.ps) {
      const e = p.d(x, y, z);
      if (p.cut) {
        if (-e > d - 0.004) c = p.c;
        continue;
      }
      const w = p.k * 0.5;
      if (w > 0 && d < 1e8) c = mix(c, p.c, smooth(w, -w, e - d));
      else if (e < d) c = p.c;
      d = Math.min(d, e);
    }
    return c;
  }
}
/** The skin of a distance field, with cells of `s` metres. `relief` moves it in or out a little. */
export function skin(f: (x: number, y: number, z: number) => number, lo: V3, hi: V3, s: number, colour: (p: V3, n: V3) => V3, kind: MeshKind = "solid", eps = s * 0.7): MeshData {
  const B = 6,
    nx = Math.ceil((hi[0] - lo[0]) / s / B) * B + 1,
    ny = Math.ceil((hi[1] - lo[1]) / s / B) * B + 1,
    nz = Math.ceil((hi[2] - lo[2]) / s / B) * B + 1,
    g = new Float32Array(nx * ny * nz).fill(1e3),
    I = (i: number, j: number, k: number) => (k * ny + j) * nx + i,
    halfD = (B * s * Math.sqrt(3)) / 2;
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = f(lo[0] + (i + B / 2) * s, lo[1] + (j + B / 2) * s, lo[2] + (k + B / 2) * s),
          far = Math.abs(c) > halfD * 1.5 + s;
        for (let kk = k; kk < Math.min(nz, k + B); kk++) for (let jj = j; jj < Math.min(ny, j + B); jj++) for (let ii = i; ii < Math.min(nx, i + B); ii++) g[I(ii, jj, kk)] = far ? c : f(lo[0] + ii * s, lo[1] + jj * s, lo[2] + kk * s);
      }
  const b = new Buf(kind),
    vi = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        const v: number[] = [];
        for (let q = 0; q < 8; q++) {
          const e = g[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
          v.push(e);
          if (e < 0) m++;
        }
        if (!m || m === 8) continue;
        let x = 0,
          y = 0,
          z = 0,
          n = 0;
        for (const [a, c] of EDGES) {
          if (v[a] < 0 === v[c] < 0) continue;
          const t = v[a] / (v[a] - v[c]);
          x += (a & 1) + ((c & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((c >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((c >> 2) - (a >> 2)) * t;
          n++;
        }
        const p: V3 = [lo[0] + (i + x / n) * s, lo[1] + (j + y / n) * s, lo[2] + (k + z / n) * s],
          nn = norm([f(p[0] + eps, p[1], p[2]) - f(p[0] - eps, p[1], p[2]), f(p[0], p[1] + eps, p[2]) - f(p[0], p[1] - eps, p[2]), f(p[0], p[1], p[2] + eps) - f(p[0], p[1], p[2] - eps)]);
        vi[I(i, j, k)] = b.v(p, colour(p, nn), nn);
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = g[I(i, j, k)] < 0;
        if (o !== g[I(i + 1, j, k)] < 0) b.quad(vi[I(i, j - 1, k - 1)], vi[I(i, j, k - 1)], vi[I(i, j, k)], vi[I(i, j - 1, k)]);
        if (o !== g[I(i, j + 1, k)] < 0) b.quad(vi[I(i - 1, j, k - 1)], vi[I(i, j, k - 1)], vi[I(i, j, k)], vi[I(i - 1, j, k)]);
        if (o !== g[I(i, j, k + 1)] < 0) b.quad(vi[I(i - 1, j - 1, k)], vi[I(i, j - 1, k)], vi[I(i, j, k)], vi[I(i - 1, j, k)]);
      }
  return b.done();
}
const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
export const clay = (c: Clay, lo: V3, hi: V3, s: number) => skin((x, y, z) => c.at(x, y, z), lo, hi, s, (p) => c.colour(p[0], p[1], p[2]));

/** n places spread evenly over a mesh's surface (where `keep` lets them). */
export function over(m: MeshData, n: number, r: Rnd, each: (p: V3, n: V3) => void) {
  const { positions: P, normals: N, indices: X } = m,
    cum = new Float64Array(X!.length / 3);
  let s = 0;
  const at = (a: Float32Array, i: number): V3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
  for (let t = 0; t < cum.length; t++) {
    const a = at(P, X![t * 3]);
    s += len(cross(sub(at(P, X![t * 3 + 1]), a), sub(at(P, X![t * 3 + 2]), a))) / 2;
    cum[t] = s;
  }
  for (let i = 0; i < n; i++) {
    const w = r() * s;
    let lo = 0,
      hi = cum.length - 1;
    while (lo < hi) {
      const m2 = (lo + hi) >> 1;
      if (cum[m2] < w) lo = m2 + 1;
      else hi = m2;
    }
    let u = r(),
      v = r();
    if (u + v > 1) (u = 1 - u), (v = 1 - v);
    const [a, b, c] = [0, 1, 2].map((k) => X![lo * 3 + k]);
    const bl = (A: Float32Array): V3 => along(mul(at(A, a), 1 - u - v), at(A, b), u, at(A, c), v);
    each(bl(P), norm(bl(N!)));
  }
}
