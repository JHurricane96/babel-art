// Tools for things people make: beams, walls laid stone by stone or board by board, roofs laid tile
// by tile, doors and windows set back in the wall. Nothing is painted on: a course of tiles is
// tiles, so low sun finds their edges. At detail 1 the pieces are larger and fewer; at 0 a wall is
// a plain face.

import { Mesh, type V3, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone } from "./mesh";
import { hash } from "./tree";
import type { MeshData } from "./types";

export type Rnd = () => number;

/** What a building is being made of, and of how many pieces. */
export type Site = { m: Mesh; glow: Mesh; R: Rnd; detail: number; seed: number; lit: number; flues: V3[] };
export const site = (seed: number, R: Rnd, detail: number, lit: number): Site => ({ m: new Mesh("solid"), glow: new Mesh("emissive", true), R, detail, seed, lit, flues: [] });
export const finish = (s: Site, more: MeshData[] = []): MeshData[] => [s.m.done(), ...(s.glow.pos.length ? [s.glow.done()] : []), ...more];

export const pick = <T>(R: Rnd, a: T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];

/** A flat face with its own normal: three or four corners in order. */
export function face(m: Mesh, ps: V3[], n: V3, c: V3 | V3[], open = 1) {
  const id = ps.map((p, i) => m.v(p, Array.isArray(c[0]) ? (c as V3[])[i] : (c as V3), n, 0, open));
  m.tri(id[0], id[1], id[2]);
  if (id.length > 3) m.tri(id[0], id[2], id[3]);
}

/** A box from its centre and three half-edges. */
export function box(m: Mesh, c: V3, a: V3, b: V3, d: V3, col: V3) {
  const P = (i: number, j: number, k: number) => along(c, a, i, b, j, d, k);
  for (const s of [-1, 1]) {
    face(m, [P(s, -1, -1), P(s, 1, -1), P(s, 1, 1), P(s, -1, 1)], norm(mul(a, s)), col);
    face(m, [P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)], norm(mul(b, s)), tone(col, s > 0 ? 1.04 : 0.86));
    face(m, [P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)], norm(mul(d, s)), col);
  }
}

/** A squared timber from a to b, `w` across and `h` deep (whole sizes); `up` is the way `h` runs. */
export function beam(m: Mesh, a: V3, b: V3, w: number, h: number, col: V3, up: V3 = UP) {
  const t = norm(sub(b, a));
  let s = cross(t, up);
  if (Math.hypot(...s) < 0.05) s = cross(t, [1, 0, 0]);
  s = norm(s);
  const u = norm(cross(s, t));
  box(m, mul(add(a, b), 0.5), mul(sub(b, a), 0.5), mul(u, h / 2), mul(s, w / 2), col);
}

/** A round post or pole, with a cut end. */
export function pole(m: Mesh, a: V3, b: V3, r0: number, r1: number, col: V3, sides = 6) {
  const t = norm(sub(b, a));
  let s = cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : UP);
  s = norm(s);
  const u = cross(s, t),
    ring = (p: V3, r: number, k: number) =>
      Array.from({ length: sides }, (_, i) => {
        const q = (i / sides) * 6.283,
          n = along([0, 0, 0], s, Math.cos(q), u, Math.sin(q));
        return m.v(along(p, n, r), tone(col, k * (i % 2 ? 0.94 : 1.03)), n, 0, 1);
      }),
    A = ring(a, r0, 0.85),
    B = ring(b, r1, 1);
  for (let i = 0; i < sides; i++) m.quad(A[i], A[(i + 1) % sides], B[(i + 1) % sides], B[i]);
  const c = m.v(b, tone(col, 1.15), t, 0, 1),
    rim = Array.from({ length: sides }, (_, i) => {
      const q = (i / sides) * 6.283;
      return m.v(along(b, s, Math.cos(q) * r1, u, Math.sin(q) * r1), tone(col, 1.1), t, 0, 1);
    });
  for (let i = 0; i < sides; i++) m.tri(c, rim[i], rim[(i + 1) % sides]);
}

export const STONES = ["#8b8579", "#7a766d", "#988f80", "#6b6964", "#857a6a"].map(hex);
export type Boards = { cols: V3[]; w: number };
export type Finish = { kind: "stone"; cols?: V3[] } | { kind: "boards"; cols: V3[]; w?: number } | { kind: "plaster"; col: V3; timber: V3 };

export type Opening = { s: number; y: number; w: number; h: number; kind: "window" | "door" | "loft"; col: V3; shutters?: V3 };

/** Noise that runs smoothly from one metre to the next: 0 to 1. */
export function drift(seed: number, x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = smooth(0, 1, x - a),
    v = smooth(0, 1, y - b);
  return lerp(lerp(hash(seed, a, b), hash(seed, a + 1, b), u), lerp(hash(seed, a, b + 1), hash(seed, a + 1, b + 1), u), v);
}

export const DAMP = hex("#4b5138");

/**
 * A wall: from `p0` along `d` for `w` metres, between heights `y0` and `top(s)`, facing `out`.
 * Openings are cut round, set back, framed and filled.
 */
export function wall(S: Site, p0: V3, d: V3, out: V3, w: number, y0: number, top: (s: number) => number, f: Finish, holes: Opening[] = []) {
  const { m, R, detail } = S,
    W = (s: number, y: number, o = 0): V3 => along([p0[0], 0, p0[2]], d, s, UP, y, out, o),
    base = f.kind === "stone" ? hex("#5d5951") : f.kind === "boards" ? tone(f.cols[0], 0.42) : f.col,
    damp = (c: V3, y: number, s: number) => mix(c, DAMP, 0.5 * smooth(0.9, 0, y) * (0.4 + 0.6 * hash(S.seed, Math.round(s * 2), 3))),
    free = (a: number, b: number, ya: number, yb: number) => !holes.some((h) => a < h.s + h.w / 2 - 0.01 && b > h.s - h.w / 2 + 0.01 && ya < h.y + h.h - 0.01 && yb > h.y + 0.01);
  // the face behind: columns between the edges of the openings and the breaks in the top line
  const cuts = [0, w / 2, w, ...holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2])].filter((x) => x >= 0 && x <= w).sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i];
    if (b - a < 0.005) continue;
    const here = holes.filter((h) => h.s - h.w / 2 < b - 0.004 && h.s + h.w / 2 > a + 0.004).sort((p, q) => p.y - q.y);
    let y = y0;
    const cell = (ya: number, yb0: number, yb1: number) => {
      if (Math.max(yb0, yb1) - ya < 0.01) return;
      const c = (yy: number, ss: number) => damp(f.kind === "plaster" ? tone(f.col, 0.94 + 0.1 * hash(S.seed, Math.round(ss * 3), Math.round(yy * 3))) : base, yy, ss);
      // plaster is uneven: a grid, not one flat sheet
      const nx = f.kind === "plaster" && detail > 0 ? Math.max(1, Math.round((b - a) / 0.5)) : 1,
        ny = f.kind === "plaster" && detail > 0 ? Math.max(1, Math.round((yb0 - ya) / 0.5)) : 1;
      for (let q = 0; q < nx; q++)
        for (let r = 0; r < ny; r++) {
          const at2 = (u: number, v: number): V3 => {
            const s = lerp(a, b, u / nx),
              yy = lerp(ya, lerp(yb0, yb1, u / nx), v / ny);
            return W(s, yy, f.kind === "plaster" && u > 0 && u < nx && v > 0 && v < ny ? 0.02 * (hash(S.seed + 5 + i, u, v) - 0.5) : 0);
          };
          const [A, B, C, D] = [at2(q, r), at2(q + 1, r), at2(q + 1, r + 1), at2(q, r + 1)];
          face(m, [A, B, C, D], out, [A, B, C, D].map((p) => c(p[1], along([0, 0, 0], sub(p, p0), 1)[0] * d[0] + (p[2] - p0[2]) * d[2])));
        }
    };
    for (const h of here) {
      cell(y, h.y, h.y);
      y = h.y + h.h;
    }
    cell(y, top(a), top(b));
  }

  if (f.kind === "stone" && detail > 0) {
    courses(S, W, d, out, w, y0, top, f.cols ?? STONES, holes, damp);
  } else if (f.kind === "boards" && detail > 0) {
    const bw = (f.w ?? 0.19) * (detail === 2 ? 1 : 2);
    let s = 0;
    while (s < w - 0.01) {
      let sw = Math.min(bw * (0.8 + 0.4 * R()), w - s);
      if (w - s - sw < 0.06) sw = w - s;
      const c = tone(pick(R, f.cols), 0.84 + 0.3 * R()),
        o = 0.018 + 0.02 * R(),
        a = s + 0.006,
        b = s + sw - 0.006;
      // a board runs from sill to eave, and is cut by any opening it meets
      let y = y0 + 0.04 * R();
      const cutsY = holes.filter((h) => a < h.s + h.w / 2 && b > h.s - h.w / 2).sort((p, q) => p.y - q.y),
        put = (ya: number, yb0: number, yb1: number) => {
          if (Math.min(yb0, yb1) - ya < 0.05) return;
          const lo = damp(tone(c, 0.82), ya, s);
          face(m, [W(a, ya, o), W(b, ya, o), W(b, yb1, o), W(a, yb0, o)], out, [lo, lo, c, c]);
          face(m, [W(a, ya, 0), W(a, ya, o), W(a, yb0, o), W(a, yb0, 0)], mul(d, -1), tone(c, 0.8));
          face(m, [W(b, ya, 0), W(b, ya, o), W(b, yb1, o), W(b, yb1, 0)], d, tone(c, 0.8));
          face(m, [W(a, ya, 0), W(b, ya, 0), W(b, ya, o), W(a, ya, o)], [0, -1, 0], tone(c, 0.5));
        };
      for (const h of cutsY) {
        put(y, h.y, h.y);
        y = h.y + h.h;
      }
      put(y, top(a), top(b));
      s += sw;
    }
  } else if (f.kind === "plaster" && detail > 0) {
    // the frame shows: posts, a sill, a plate, studs, and braces at the corners
    const T = f.timber,
      t = 0.15,
      hi = Math.min(top(0), top(w)),
      bm = (s0: number, ya: number, s1: number, yb: number, k = 1) => beam(m, W(s0, ya, 0.012), W(s1, yb, 0.012), t * k, 0.07, tone(T, 0.85 + 0.3 * R()), out);
    bm(0, y0 + t / 2, w, y0 + t / 2);
    bm(0, hi - t / 2, w, hi - t / 2);
    const n = Math.max(2, Math.round(w / 1.15));
    for (let i = 0; i <= n; i++) {
      const s = clamp((i / n) * w, t / 2, w - t / 2),
        cut = holes.filter((h) => s > h.s - h.w / 2 - t / 2 && s < h.s + h.w / 2 + t / 2).sort((p, q) => p.y - q.y);
      let y = y0 + t;
      for (const h of cut) {
        if (h.y - y > 0.12) bm(s, y, s, h.y);
        y = h.y + h.h;
      }
      if (hi - t - y > 0.12) bm(s, y, s, hi - t);
    }
    for (const [a, b] of [
      [t, w / n - t / 2],
      [w - t, w - w / n + t / 2],
    ])
      if (free(Math.min(a, b), Math.max(a, b), y0 + t, hi - t)) bm(a, y0 + t, b, hi - t, 0.8);
    // the gable: king post and struts
    if (top(w / 2) > hi + 0.5) {
      if (!holes.some((h) => h.y > hi && Math.abs(h.s - w / 2) < h.w / 2 + t)) bm(w / 2, hi, w / 2, top(w / 2) - 0.1);
      for (const q of [0.25, 0.75]) bm(w * q, hi, w * q, top(w * q) - 0.05, 0.8);
    }
  }

  for (const h of holes) fill(S, h, W, d, out);
}

/**
 * Stones laid in courses over a wall's face. `keep` leaves out those that are not seen (a place on
 * the wall and half the stone's size); `relief` is how proud they stand, `size` how large they are.
 */
export function courses(S: Site, W: (s: number, y: number, o?: number) => V3, d: V3, out: V3, w: number, y0: number, top: (s: number) => number, cols: V3[], holes: { s: number; y: number; w: number; h: number }[], damp: (c: V3, y: number, s: number) => V3, o2: { keep?: (s: number, y: number, r: number) => boolean; relief?: number; size?: number } = {}) {
  const { m, R, detail } = S,
    free = (a: number, b: number, ya: number, yb: number) => !holes.some((h) => a < h.s + h.w / 2 - 0.01 && b > h.s - h.w / 2 + 0.01 && ya < h.y + h.h - 0.01 && yb > h.y + 0.01),
    row0 = (yy: number) => Math.round(yy * 50),
    big = (detail === 2 ? 1 : 1.9) * (o2.size ?? 1);
  let y = y0,
    row = 0;
  const hi = Math.max(top(0), top(w / 2), top(w));
  while (y < hi - 0.06) {
    const ch = Math.min((0.17 + 0.15 * R()) * big * (row === 0 ? 1.35 : 1), hi - y);
    let s = 0,
      k = 0;
    while (s < w - 0.02) {
      // long and short stones turn about at the corners
      const corner = k === 0 || w - s < 0.75 * big;
      let sw = Math.min((corner ? (row % 2 ? 0.5 : 0.28) : 0.2 + 0.36 * R()) * big, w - s);
      if (w - s - sw < 0.14 * big) sw = w - s;
      // a stone stops at an opening's edge
      for (const h of holes) if (y < h.y + h.h - 0.02 && y + ch > h.y + 0.02 && s < h.s - h.w / 2 - 0.02 && s + sw > h.s - h.w / 2) sw = h.s - h.w / 2 - s;
      const inHole = holes.find((h) => y < h.y + h.h - 0.02 && y + ch > h.y + 0.02 && s + 0.01 >= h.s - h.w / 2 && s < h.s + h.w / 2 - 0.01);
      if (inHole) {
        s = inHole.s + inHole.w / 2;
        continue;
      }
      const t = Math.min(top(s + 0.02), top(s + sw - 0.02)),
        y1 = Math.min(y + ch, t);
      const stone = (a: number, b: number, ya: number, yb: number) => {
        if (o2.keep && !o2.keep((a + b) / 2, (ya + yb) / 2, Math.max(b - a, yb - ya) / 2)) return;
        // the course line wanders, so no two stones are the same shape
        const bend = (ss: number, yy: number) => (yy <= y0 + 0.01 || yy >= t - 0.02 || holes.some((h) => Math.abs(yy - h.y) < 0.05 || Math.abs(yy - h.y - h.h) < 0.05) ? 0 : 0.075 * big * (drift(S.seed + row0(yy), ss / 0.55, yy * 0.8) - 0.5)),
          g = 0.011 * big,
          e = Math.min(0.035 * big, (b - a) * 0.22, (yb - ya) * 0.26),
          o = (0.025 + 0.045 * R()) * (o2.relief ?? 1),
          j = () => (R() - 0.5) * 0.034 * big,
          c = damp(tone(pick(R, cols), 0.8 + 0.34 * R()), ya, a),
          Y = (ss: number, yy: number) => yy + bend(ss, yy),
          Fr = [W(a + g + e + j(), Y(a, ya) + g + e, o), W(b - g - e + j(), Y(b, ya) + g + e + j(), o), W(b - g - e + j(), Y(b, yb) - g - e + j(), o), W(a + g + e + j(), Y(a, yb) - g - e, o)],
          Bk = [W(a + g, Y(a, ya) + g, 0.002), W(b - g, Y(b, ya) + g, 0.002), W(b - g, Y(b, yb) - g, 0.002), W(a + g, Y(a, yb) - g, 0.002)],
          ns = [norm(along(out, UP, -0.9)), norm(along(out, d, 0.9)), norm(along(out, UP, 0.9)), norm(along(out, d, -0.9))];
        face(m, Fr, norm(along(out, d, (R() - 0.5) * 0.3, UP, (R() - 0.5) * 0.3)), [tone(c, 0.93), tone(c, 0.97), tone(c, 1.05), tone(c, 1.02)]);
        for (let q = 0; q < 4; q++) face(m, [Bk[q], Bk[(q + 1) % 4], Fr[(q + 1) % 4], Fr[q]], ns[q], tone(c, [0.7, 0.92, 1.06, 0.92][q]));
      };
      if (y1 - y > 0.05 && free(s, s + sw, y, y1)) {
        if (!corner && y1 - y > 0.24 * big && R() < 0.42) {
          const ym = lerp(y, y1, 0.38 + 0.24 * R()),
            sm = s + sw * (0.35 + 0.3 * R());
          if (R() < 0.5) stone(s, s + sw, y, ym);
          else (stone(s, sm, y, ym), stone(sm, s + sw, y, ym));
          stone(s, s + sw, ym, y1);
        } else stone(s, s + sw, y, y1);
      }
      s += sw;
      k++;
    }
    y += ch;
    row++;
  }
}

/** What sits in an opening: the reveal, the frame, and glass, a door or loft doors set back in it. */
function fill(S: Site, h: Opening, W: (s: number, y: number, o?: number) => V3, d: V3, out: V3) {
  const { m, glow, R, detail } = S,
    [a, b, y0, y1] = [h.s - h.w / 2, h.s + h.w / 2, h.y, h.y + h.h],
    deep = 0.13,
    wood = h.col;
  const dark = tone(wood, 0.45);
  if (detail > 0) {
    face(m, [W(a, y0), W(a, y1), W(a, y1, -deep), W(a, y0, -deep)], d, dark);
    face(m, [W(b, y0), W(b, y1), W(b, y1, -deep), W(b, y0, -deep)], mul(d, -1), dark);
    face(m, [W(a, y1), W(b, y1), W(b, y1, -deep), W(a, y1, -deep)], [0, -1, 0], tone(dark, 0.7));
    face(m, [W(a, y0), W(b, y0), W(b, y0, -deep), W(a, y0, -deep)], UP, wood);
  }
  const o = detail > 0 ? -deep : 0.01;
  if (h.kind === "window") {
    const lit = hash(S.seed + 17, Math.round(h.s * 10), Math.round(h.y * 10 + out[0] * 3 + out[2] * 5)) < S.lit;
    if (lit) face(glow, [W(a, y0, o), W(b, y0, o), W(b, y1, o), W(a, y1, o)], out, [hex("#a8622a"), hex("#a8622a"), hex("#cf8a42"), hex("#cf8a42")]);
    else face(m, [W(a, y0, o), W(b, y0, o), W(b, y1, o), W(a, y1, o)], norm(along(out, UP, 0.12)), [hex("#1d252b"), hex("#242d33"), hex("#4a5960"), hex("#3a484f")]);
    if (detail === 0) return;
    const bar = (s0: number, ya: number, s1: number, yb: number, t: number, f = 0.05) => beam(m, W(s0, ya, o + f / 2), W(s1, yb, o + f / 2), t, f, tone(wood, 0.9 + 0.2 * R()), out);
    const nx = h.w > 0.8 ? 3 : 2,
      ny = h.h > 0.85 ? 3 : 2;
    if (detail === 2) {
      for (let i = 1; i < nx; i++) bar(lerp(a, b, i / nx), y0, lerp(a, b, i / nx), y1, 0.028);
      for (let i = 1; i < ny; i++) bar(a, lerp(y0, y1, i / ny), b, lerp(y0, y1, i / ny), 0.028);
    } else bar(h.s, y0, h.s, y1, 0.04);
    for (const s of [a + 0.03, b - 0.03]) bar(s, y0, s, y1, 0.06, 0.06);
    // a sill that throws the rain off, and a lintel
    beam(m, W(a - 0.08, y0 - 0.035, 0.04), W(b + 0.08, y0 - 0.035, 0.04), 0.17, 0.06, tone(wood, 0.95), UP);
    beam(m, W(a - 0.1, y1 + 0.06, 0.025), W(b + 0.1, y1 + 0.06, 0.025), 0.1, 0.13, tone(wood, 0.7), UP);
    if (h.shutters)
      for (const sd of [-1, 1]) {
        const c = h.shutters,
          s0 = sd < 0 ? a - h.w * 0.52 : b + 0.02,
          n = detail === 2 ? 3 : 1;
        for (let i = 0; i < n; i++) box(m, W(s0 + ((i + 0.5) / n) * h.w * 0.5, (y0 + y1) / 2, 0.065), mul(d, (h.w * 0.25) / n - 0.004), mul(UP, h.h / 2), mul(out, 0.014), tone(c, 0.82 + 0.3 * R()));
        if (detail === 2) for (const q of [0.2, 0.8]) box(m, W(s0 + h.w * 0.25, lerp(y0, y1, q), 0.088), mul(d, h.w * 0.24), mul(UP, 0.03), mul(out, 0.01), tone(c, 0.7));
      }
    return;
  }
  // a door: upright boards, ledges, a frame
  const n = detail === 2 ? Math.max(4, Math.round(h.w / 0.17)) : detail === 1 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const c = tone(wood, 0.8 + 0.32 * R());
    if (detail === 0) face(m, [W(a, y0, o), W(b, y0, o), W(b, y1, o), W(a, y1, o)], out, c);
    else box(m, W(lerp(a, b, (i + 0.5) / n), (y0 + y1) / 2, o + 0.03 + 0.006 * R()), mul(d, h.w / n / 2 - 0.004), mul(UP, h.h / 2), mul(out, 0.02), c);
  }
  if (detail === 0) return;
  if (h.kind === "loft") beam(m, W(h.s, y0, o + 0.06), W(h.s, y1, o + 0.06), 0.03, 0.03, tone(wood, 0.3), out);
  for (const q of detail === 2 ? [0.16, 0.5, 0.84] : [0.5]) box(m, W(h.s, lerp(y0, y1, q), o + 0.066), mul(d, h.w * 0.46), mul(UP, 0.045), mul(out, 0.012), tone(wood, 0.66));
  for (const s of [a - 0.045, b + 0.045]) beam(m, W(s, y0, 0.03), W(s, y1 + 0.1, 0.03), 0.11, 0.07, tone(wood, 0.62), out);
  beam(m, W(a - 0.12, y1 + 0.075, 0.035), W(b + 0.12, y1 + 0.075, 0.035), 0.1, 0.15, tone(wood, 0.6), UP);
  if (detail === 2) box(m, W(b - 0.1, y0 + h.h * 0.5, o + 0.09), mul(d, 0.014), mul(UP, 0.05), mul(out, 0.02), hex("#1f1d1b"));
}

export type Roofing = { kind: "tile" | "slate" | "shingle" | "thatch"; cols: V3[]; moss: number };
export const ROOFS: Record<string, { cols: string[]; w: number; h: number; t: number }> = {
  tile: { cols: ["#7c4f40", "#6e473b", "#875b49", "#64443a", "#785444"], w: 0.2, h: 0.21, t: 0.032 },
  slate: { cols: ["#565d64", "#4a5158", "#646a6e", "#59585c", "#414950"], w: 0.27, h: 0.22, t: 0.018 },
  shingle: { cols: ["#81776a", "#6f665b", "#91887a", "#5f5850", "#7b6d5c"], w: 0.17, h: 0.26, t: 0.026 },
  thatch: { cols: ["#8a7f66", "#7b705a", "#706752"], w: 0.4, h: 0.4, t: 0.3 },
};

/**
 * One slope of a roof: `e0` is a bottom corner, `u` runs along the eave for `L`, `v` runs up the
 * slope for `H`. It is laid in courses from the eave up, and the whole sags a little (`sag`, metres
 * in the middle of the ridge).
 */
export function slope(S: Site, e0: V3, u: V3, L: number, v: V3, H: number, r: Roofing, sag: number) {
  const { m, R, detail, seed } = S;
  let n = norm(cross(u, v));
  if (n[1] < 0) n = mul(n, -1);
  const K = ROOFS[r.kind],
    at = (s: number, t: number, o = 0): V3 => along(along(e0, u, s, v, t, n, o), UP, -sag * Math.sin(Math.PI * clamp(s / L)) * (0.25 + 0.75 * clamp(t / H))),
    mossy = (s: number, t: number) => r.moss * smooth(0.42, 0.85, 0.7 * drift(seed + 31, s / 1.3, t / 1.1) + 0.3 * drift(seed + 37, s / 0.35, t / 0.35) + 0.16 * (1 - t / H)),
    green = hex("#545a3a");
  // the underside, seen at the eaves
  const under = tone(r.cols[0], 0.35),
    nu = mul(n, -1),
    seg = detail === 0 ? 1 : 4;
  for (let i = 0; i < seg; i++) face(m, [at((i / seg) * L, 0, -0.03), at(((i + 1) / seg) * L, 0, -0.03), at(((i + 1) / seg) * L, H, -0.03), at((i / seg) * L, H, -0.03)], nu, under);
  if (detail === 0) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) face(m, [at((i / 4) * L, (j / 3) * H), at(((i + 1) / 4) * L, (j / 3) * H), at(((i + 1) / 4) * L, ((j + 1) / 3) * H), at((i / 4) * L, ((j + 1) / 3) * H)], n, tone(mix(pick(R, r.cols), green, mossy((i / 4) * L, (j / 3) * H)), 0.92 + 0.16 * R()));
    return;
  }
  const big = detail === 2 ? 1 : 2.1,
    ch = K.h * big,
    rows = Math.max(2, Math.round(H / ch)),
    dn = norm(along([0, 0, 0], v, -1, n, 0.15));
  for (let j = 0; j < rows; j++) {
    const t0 = (j / rows) * H - (j === 0 ? 0.03 : 0),
      t1 = Math.min(H, ((j + 1) / rows) * H + ch * 0.18);
    let s = -(j % 2) * K.w * big * 0.5;
    while (s < L - 0.01) {
      const tw = K.w * big * (0.86 + 0.28 * R()),
        a = Math.max(0, s) + 0.004,
        b = Math.min(L, s + tw) - 0.004;
      s += tw;
      if (b - a < 0.03) continue;
      const slip = R() < 0.03 ? -0.05 : 0, // here and there one has slipped
        lift = K.t * big * (0.85 + 0.5 * R()),
        drop = (R() - 0.5) * 0.025 * big + slip,
        c = tone(mix(pick(R, r.cols), green, mossy(a, t0)), 0.84 + 0.3 * R()),
        tilt = (R() - 0.5) * 0.008,
        A = at(a, t0 + drop, lift + tilt),
        B = at(b, t0 + drop, lift - tilt),
        C = at(b, t1, 0.004),
        D = at(a, t1, 0.004);
      face(m, [A, B, C, D], norm(along(n, v, 0.07, u, (R() - 0.5) * 0.1)), [tone(c, 1.05), tone(c, 1.05), tone(c, 0.86), tone(c, 0.86)]);
      face(m, [at(a, t0 + drop, -0.01), at(b, t0 + drop, -0.01), B, A], dn, tone(c, 0.62));
      if (detail === 2) {
        face(m, [at(a, t0 + drop, -0.01), A, D], mul(u, -1), tone(c, 0.7));
        face(m, [at(b, t0 + drop, -0.01), B, C], u, tone(c, 0.7));
      }
    }
  }
}

/** The caps along a ridge, from a to b, following the sag. */
export function ridge(S: Site, a: V3, b: V3, sag: number, col: V3, r = 0.13) {
  const L = Math.hypot(...sub(b, a)),
    n = Math.max(2, Math.round(L / (S.detail === 2 ? 0.36 : 0.9))),
    P = (t: number, o = 0): V3 => along(along(a, sub(b, a), t), UP, -sag * Math.sin(Math.PI * t) + o),
    d = norm(sub(b, a)),
    s = norm(cross(d, UP));
  for (let i = 0; i < n; i++) {
    const p = P(i / n, 0.02 * S.R()),
      q = P((i + 1.12) / n > 1 ? 1 : (i + 1.12) / n, 0.03),
      c = tone(col, 0.8 + 0.35 * S.R()),
      k = 5,
      row = (x: V3) => Array.from({ length: k }, (_, j) => {
        const g = (j / (k - 1)) * Math.PI,
          nn = along([0, 0, 0], s, Math.cos(g), UP, Math.sin(g));
        return S.m.v(along(x, nn, r, UP, -r * 0.35), tone(c, 0.8 + 0.25 * Math.sin(g)), nn, 0, 1);
      }),
      A = row(p),
      B = row(q);
    for (let j = 1; j < k; j++) S.m.quad(A[j - 1], A[j], B[j], B[j - 1]);
  }
}
