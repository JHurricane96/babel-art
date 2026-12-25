// Where people live, country by country, made to be painted: a round felt tent, a mud-walled house and its yard, a tent of hides,
// a log cabin under turf. Small and plain. The door looks to +x; the foot is at the origin; nobody is at home in the picture but
// for a light (`lit` 0 to 1: how likely each window, and the door of a tent, has one).
import { Mesh, UP, add, along, clamp, cross, dot, hex, len, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { chunk, colours, curve, dab, detailOf, h1, habitOf, mottle } from "./painted-kit";
import type { MeshData, Model, Params } from "./types";

// ------------------------------------------------------------ the kit

/** What is being built, and how finely. `leaf`: what the wind moves. */
export interface Yard {
  m: Mesh;
  glow: Mesh;
  leaf: Mesh;
  detail: number;
  lit: number;
  ph: number;
}
export const yard = (seed: number, P: Params): Yard => ({ m: new Mesh("solid"), glow: new Mesh("emissive", true), leaf: new Mesh("foliage"), detail: detailOf(P), lit: clamp(Number(P.lit ?? 0)), ph: h1(seed * 1.3) * 9 });
/** What was drawn, moved by `by` (m along x and z), so that a pair stands about its origin. What is under the ground goes `deep` farther down, for ground that falls away. */
export const built = (Y: Yard, by: [number, number] = [0, 0], deep = 0.5): MeshData[] =>
  [Y.m, Y.glow, Y.leaf].filter((m) => m.tris > 0).map((m) => {
    const d = m.done();
    for (let i = 0; i < d.positions.length; i += 3) {
      (d.positions[i] += by[0]), (d.positions[i + 2] += by[1]);
      if (d.positions[i + 1] < -0.03) d.positions[i + 1] -= deep;
    }
    return d;
  });

/** From a to b in steps of about `step`, stopping at each of `at` too. */
export const breaks = (a: number, b: number, step: number, at: number[] = []) => {
  const fixed = [a, ...at.filter((x) => x > a + 1e-3 && x < b - 1e-3), b].sort((x, y) => x - y),
    out = [a];
  for (let i = 1; i < fixed.length; i++) {
    const n = Math.max(1, Math.round((fixed[i] - fixed[i - 1]) / step));
    for (let k = 1; k <= n; k++) if (fixed[i] - fixed[i - 1] > 1e-3) out.push(lerp(fixed[i - 1], fixed[i], k / n));
  }
  return out;
};
/** A surface through `at(u, v)` at the given steps, lit as it lies, its light side to `out`. */
export function sheet(m: Mesh, us: number[], vs: number[], at: (u: number, v: number) => V3, out: (u: number, v: number) => V3, col: (p: V3, u: number, v: number) => V3, o: { skip?: (u: number, v: number) => boolean; open?: (p: V3) => number; wind?: (u: number, v: number) => number; flat?: boolean } = {}) {
  const e = 0.01 * (us[us.length - 1] - us[0]),
    f = 0.01 * (vs[vs.length - 1] - vs[0]),
    normal = (u: number, v: number): V3 => {
      const n = cross(sub(at(u + e, v), at(u - e, v)), sub(at(u, v + f), at(u, v - f))),
        h = out(u, v);
      return len(n) < 1e-9 ? h : norm(mul(n, dot(n, h) < 0 ? -1 : 1));
    },
    put = (u: number, v: number, n: V3) => {
      const p = at(u, v);
      return m.v(p, col(p, u, v), n, o.wind?.(u, v) ?? 0, o.open?.(p) ?? 0.95);
    },
    V = o.flat ? [] : us.map((u) => vs.map((v) => put(u, v, normal(u, v))));
  for (let i = 0; i + 1 < us.length; i++)
    for (let j = 0; j + 1 < vs.length; j++) {
      const [u, v] = [(us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2];
      if (o.skip?.(u, v)) continue;
      if (o.flat) {
        const n = normal(u, v),
          [a, b, c, d] = [put(us[i], vs[j], n), put(us[i + 1], vs[j], n), put(us[i + 1], vs[j + 1], n), put(us[i], vs[j + 1], n)];
        m.quad(a, b, c, d);
      } else m.quad(V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]);
    }
}
export const quad = (m: Mesh, ps: V3[], out: V3, c: V3 | V3[], open = 0.9) => {
  let n = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
  if (len(n) < 1e-9) return;
  n = norm(mul(n, dot(n, out) < 0 ? -1 : 1));
  const i = ps.map((p, k) => m.v(p, Array.isArray(c[0]) ? (c as V3[])[k] : (c as V3), n, 0, open));
  for (let k = 1; k + 1 < i.length; k++) m.tri(i[0], i[k], i[k + 1]);
};
/** A squared timber: `w` across, `t` deep along `up`. Its under side is left out from afar. */
export function timber(Y: Yard, a: V3, b: V3, w: number, t: number, c: V3, up: V3 = UP) {
  const d = norm(sub(b, a)),
    s = norm(Math.abs(dot(d, up)) > 0.98 ? cross(d, [0, 0, 1]) : cross(d, up)),
    u = cross(s, d),
    P = (p: V3, i: number, j: number) => along(p, s, (i * w) / 2, u, (j * t) / 2);
  for (const [i, j, n, k] of [[1, 0, s, 0.98], [-1, 0, mul(s, -1), 0.94], [0, 1, u, 1.05], [0, -1, mul(u, -1), 0.8]] as [number, number, V3, number][])
    quad(Y.m, i ? [P(a, i, -1), P(b, i, -1), P(b, i, 1), P(a, i, 1)] : [P(a, -1, j), P(b, -1, j), P(b, 1, j), P(a, 1, j)], n, tone(c, k));
  if (Y.detail) for (const [p, q] of [[a, -1], [b, 1]] as [V3, number][]) quad(Y.m, [P(p, -1, -1), P(p, 1, -1), P(p, 1, 1), P(p, -1, 1)], mul(d, q), tone(c, 1.08));
}
/** A round pole; `cut` shows its pale end. */
export function stick(Y: Yard, a: V3, b: V3, r0: number, r1: number, c: V3, o: { sides?: number; cut?: V3 } = {}) {
  const d = norm(sub(b, a)),
    s = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : UP)),
    u = cross(s, d),
    n = o.sides ?? [3, 4, 6][Y.detail],
    ring = (p: V3, r: number) => Array.from({ length: n }, (_, i) => {
      const q = add(mul(s, Math.cos((i / n) * TAU)), mul(u, Math.sin((i / n) * TAU)));
      return Y.m.v(along(p, q, r), tone(c, 0.94 + 0.12 * h1(i + a[2] * 3)), q, 0, 0.9);
    }),
    A = ring(a, r0),
    B = ring(b, r1);
  for (let i = 0; i < n; i++) Y.m.quad(A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]);
  if (o.cut) quad(Y.m, Array.from({ length: n }, (_, i) => along(b, add(mul(s, Math.cos((i / n) * TAU)), mul(u, Math.sin((i / n) * TAU))), r1)), d, o.cut);
}
/** What stands round a middle: `prof` its radius and height, from the foot up. */
export function turned(Y: Yard, c: V3, prof: [number, number][], n: number, col: (p: V3, t: number) => V3) {
  const at = (u: number, v: number): V3 => {
    const [r, y] = [0, 1].map((e) => curve(prof.map((q): V3 => [q[0], q[1], 0]), clamp(v))[e]);
    return [c[0] + Math.cos(u) * r, c[1] + y, c[2] + Math.sin(u) * r];
  };
  sheet(Y.m, breaks(0, TAU, TAU / n), breaks(0, 1, 1 / ((prof.length - 1) * [1, 1, 2][Y.detail])), at, (u, v) => norm([Math.cos(u), 0.4 * v, Math.sin(u)]), (p, _u, v) => col(p, v));
}

/** An opening in a wall: its middle along the wall, its foot, its size. */
export interface Hole {
  s: number;
  y: number;
  w: number;
  h: number;
  door?: V3;
}
/** A way round something, or along it: where `s` metres along it is, and which way is out. */
export interface Way {
  L: number;
  at: (s: number) => { p: V3; n: V3 };
  corners: number[];
}
/** Round a box with rounded corners, from the middle of its +x side, turning toward +z. */
export const round = (cx: number, cz: number, hx: number, hz: number, r: number): Way => {
  const a = Math.max(0.01, 2 * (hz - r)),
    b = Math.max(0.01, 2 * (hx - r)),
    q = (Math.PI / 2) * r,
    segs: [number, (t: number) => { p: V3; n: V3 }][] = [];
  const line = (x: number, z: number, d: V3, n: V3, L: number) => segs.push([L, (t) => ({ p: [cx + x + d[0] * t, 0, cz + z + d[2] * t], n })]),
    bend = (x: number, z: number, a0: number) => segs.push([q, (t) => ({ p: [cx + x + Math.cos(a0 + t / r) * r, 0, cz + z + Math.sin(a0 + t / r) * r], n: azel(a0 + t / r, 0) })]);
  line(hx, 0, [0, 0, 1], [1, 0, 0], a / 2), bend(hx - r, hz - r, 0), line(hx - r, hz, [-1, 0, 0], [0, 0, 1], b), bend(-hx + r, hz - r, Math.PI / 2);
  line(-hx, hz - r, [0, 0, -1], [-1, 0, 0], a), bend(-hx + r, -hz + r, Math.PI), line(-hx + r, -hz, [1, 0, 0], [0, 0, -1], b), bend(hx - r, -hz + r, 1.5 * Math.PI), line(hx, -hz + r, [0, 0, 1], [1, 0, 0], a / 2);
  const ends = segs.reduce<number[]>((s, x) => [...s, (s[s.length - 1] ?? 0) + x[0]], []),
    L = ends[ends.length - 1];
  return {
    L,
    corners: ends.slice(0, -1),
    at: (s) => {
      const x = ((s % L) + L) % L,
        i = Math.min(segs.length - 1, ends.findIndex((e) => x <= e + 1e-9));
      return segs[i][1](x - (i ? ends[i - 1] : 0));
    },
  };
};
/** The side of such a box that looks to `side`, `t` metres from its middle: how far round that is. */
export const place = (w: Way, side: "+x" | "-x" | "+z" | "-z", t: number) => {
  const c = w.corners;
  return side === "+x" ? (t >= 0 ? t : w.L + t) : side === "+z" ? (c[1] + c[2]) / 2 - t : side === "-x" ? (c[3] + c[4]) / 2 - t : (c[5] + c[6]) / 2 + t;
};
/** A wall along a way, with openings set back in it. `lean`: how far in it is at a height; `top`: how high it is. */
export function walled(Y: Yard, W: Way, holes: Hole[], y0: number, top: (s: number) => number, lean: (s: number, y: number) => number, col: (p: V3, s: number, y: number) => V3, o: { step: number; deep: number; wood: V3 }) {
  const at = (s: number, y: number, back = 0): V3 => {
      const { p, n } = W.at(s);
      return add([p[0], y, p[2]], mul(n, -lean(s, y) - back));
    },
    shift = Math.max(0.02, W.at(0) ? 0.02 : 0),
    // (it begins beside the door, so that no opening lies across its seam)
    s0 = holes.reduce((s, h) => (h.s - h.w / 2 < shift || h.s + h.w / 2 > W.L ? Math.max(s, (h.s + h.w / 2 + 0.2) % W.L) : s), 0),
    H = holes.map((h) => ({ ...h, s: h.s < s0 ? h.s + W.L : h.s })),
    low = Math.min(...breaks(0, W.L, W.L / 40).map(top)),
    us = breaks(s0, s0 + W.L, o.step, [...H.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2]), ...W.corners.flatMap((c) => [c, c + W.L])]),
    // (the last tenth of its height follows its top)
    vs = breaks(y0, low - 0.05, o.step, H.flatMap((h) => [h.y, h.y + h.h])),
    T = low - 0.05 + 1;
  sheet(
    Y.m, us, [...vs, T],
    (s, v) => at(s, v > low - 0.05 ? lerp(low - 0.05, top(s), v - low + 0.05) : v),
    (s) => W.at(s).n, (p, s) => col(p, s, p[1]),
    { skip: (s, v) => H.some((h) => Math.abs(s - h.s) < h.w / 2 && v > h.y && v < h.y + h.h), open: (p) => 0.55 + 0.4 * smooth(0, 0.7, p[1] - y0) },
  );
  for (const h of H) {
    const [a, b] = [h.s - h.w / 2, h.s + h.w / 2],
      [ya, yb] = [h.y, h.y + h.h],
      { n, p } = W.at(h.s),
      d = norm(sub(W.at(h.s + 0.05).p, W.at(h.s - 0.05).p)),
      deep = Y.detail ? o.deep : 0.02,
      q = (s: number, y: number, back: number): V3 => along(add(mul(d, s - h.s), [p[0], y, p[2]]), n, -lean(h.s, y) - back),
      shade = (s: number, y: number) => tone(col(at(s, y), s, y), 0.72);
    if (Y.detail) {
      quad(Y.m, [at(a, ya), q(a, ya, deep), q(a, yb, deep), at(a, yb)], d, shade(a, ya), 0.5);
      quad(Y.m, [at(b, ya), q(b, ya, deep), q(b, yb, deep), at(b, yb)], mul(d, -1), shade(b, ya), 0.5);
      quad(Y.m, [at(a, ya), at(b, ya), q(b, ya, deep), q(a, ya, deep)], UP, tone(shade(a, ya), 1.3), 0.8);
      quad(Y.m, [at(a, yb), at(b, yb), q(b, yb, deep), q(a, yb, deep)], [0, -1, 0], shade(a, yb), 0.35);
    }
    if (h.door) {
      const N = [1, 2, 5][Y.detail];
      for (let i = 0; i < N; i++) {
        const [u, v] = [lerp(a, b, i / N) + (N > 1 ? 0.006 : 0), lerp(a, b, (i + 1) / N) - (N > 1 ? 0.006 : 0)],
          c = tone(h.door, 0.86 + 0.26 * h1(i * 3.1 + Y.ph));
        quad(Y.m, [q(u, ya, deep), q(v, ya, deep), q(v, yb, deep), q(u, yb, deep)], n, [tone(c, 0.8), tone(c, 0.8), c, c], 0.6);
      }
      if (Y.detail) for (const t of [0.2, 0.78]) timber(Y, q(a + 0.03, lerp(ya, yb, t), deep - 0.02), q(b - 0.03, lerp(ya, yb, t), deep - 0.02), 0.04, 0.09, tone(h.door, 0.72));
    } else {
      const lit = h1(h.s * 3.3 + h.y * 7.1 + Y.ph) < Y.lit;
      if (lit) {
        const g = [q(a, ya, deep), q(b, ya, deep), q(b, yb, deep), q(a, yb, deep)].map((x, i) => Y.glow.v(x, hex(i < 2 ? "#a8622a" : "#cf8a42"), n, 0, 1));
        Y.glow.quad(g[0], g[1], g[2], g[3]);
      } else quad(Y.m, [q(a, ya, deep), q(b, ya, deep), q(b, yb, deep), q(a, yb, deep)], n, colours("#1e1d1f", "#1e1d1f", "#38383c", "#38383c"), 0.5);
      if (Y.detail) timber(Y, q(h.s, ya, deep - 0.05), q(h.s, yb, deep - 0.05), 0.05, 0.05, tone(o.wood, 0.8), n);
    }
    // the timber over it, let into the wall
    if (Y.detail) timber(Y, q(a - 0.14, yb + 0.06, -0.015), q(b + 0.14, yb + 0.06, -0.015), 0.1, 0.13, o.wood);
  }
}

/** Firewood, split and stacked: along `d` from `a`, its ends to `n`. */
export function woodpile(Y: Yard, a: V3, d: V3, n: V3, L: number, H: number, c: V3) {
  const pale = mix(c, hex("#b09a78"), 0.6),
    r = [0.3, 0.17, 0.085][Y.detail],
    rows = Math.max(1, Math.round(H / (1.75 * r)));
  for (let j = 0; j < rows; j++) {
    const N = Math.max(1, Math.round((L * (1 - 0.12 * (j / rows))) / (2 * r)) - (j % 2));
    for (let i = 0; i < N; i++) {
      const e = h1(i * 3.1 + j * 7.7 + Y.ph),
        p = along(along(a, d, (i + 0.5 + 0.5 * (j % 2)) * 2 * r), UP, (j + 0.5) * 1.75 * r, n, 0.05 * e);
      quad(Y.m, Array.from({ length: Y.detail === 2 ? 5 : 4 }, (_, k) => { const t = ((k + e) / (Y.detail === 2 ? 5 : 4)) * TAU; return along(p, d, Math.cos(t) * r * (0.85 + 0.2 * h1(k + i)), UP, Math.sin(t) * r * 0.95); }), n, tone(pale, 0.8 + 0.35 * e), 0.8);
    }
  }
  // its bark, on top and at its ends
  const back = mul(n, -0.42);
  quad(Y.m, [along(a, UP, H), along(along(a, d, L), UP, H), add(along(along(a, d, L), UP, H), back), add(along(a, UP, H), back)], UP, tone(c, 0.9));
  for (const [x, s] of [[a, -1], [along(a, d, L), 1]] as [V3, number][])
    for (let j = 0, k = Y.detail ? rows : 1; j < k; j++) {
      const [y0, y1] = [(j / k) * H, ((j + 1) / k) * H],
        o = Y.detail && j % 2 ? -0.05 : 0,
        q = (y: number, z: number): V3 => along(add(along(x, UP, y), mul(back, z)), d, s * o),
        e = tone(mix(c, pale, 0.3 * h1(j * 5.7 + s)), 0.85 + 0.3 * h1(j * 3.3 + s));
      quad(Y.m, [q(y0, 0), q(y1, 0), q(y1, 1), q(y0, 1)], norm(add(mul(d, s), [0, 0.25, 0])), Y.detail ? [tone(e, 0.7), tone(e, 1.1), tone(e, 1.1), tone(e, 0.7)] : e);
    }
}

// ------------------------------------------------------------ the felt tent

const ger: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    H = [
      { r: 2.9, felt: "#b5ada0", door: "#7a4636" },
      { r: 2.7, felt: "#aba08c", door: "#5a6458", more: 1 }, // a small one beside it, for stores
      { r: 2.5, felt: "#90816c", door: "#6b553c", worn: 1 }, // old felt, patched
      { r: 3.1, felt: "#b3aca2", door: "#8a6a3a" },
      { r: 3.4, felt: "#aeaaa2", door: "#6d4038", porch: 1 }, // the large one, with a cloth out over its door
      { r: 2.8, felt: "#a79d8b", door: "#546068", pen: 1 }, // a pen of hurdles against it
    ][habit] as { r: number; felt: string; door: string; more?: number; worn?: number; porch?: number; pen?: number },
    rope = hex("#4f4336"),
    one = (cx: number, cz: number, r: number, felt: V3, door: V3, turn: number) => {
      const wall = 1.45 + 0.05 * r,
        peak = wall + r * 0.42,
        n = [12, 22, 40][Y.detail],
        spin = (p: V3): V3 => [cx + p[0] * Math.cos(turn) - p[2] * Math.sin(turn), p[1], cz + p[0] * Math.sin(turn) + p[2] * Math.cos(turn)],
        W: Way = { L: TAU * r, corners: [], at: (s) => ({ p: spin([Math.cos(s / r) * r, 0, Math.sin(s / r) * r]), n: azel(s / r + turn, 0) }) },
        // felt in lengths, each its own shade, dirty along the ground
        cloth = (p: V3, a: number, y: number, roof: boolean): V3 => {
          const k = Math.floor((a / TAU) * (roof ? 6 : 5) + (roof ? 0.3 : 0));
          let c = tone(felt, (0.93 + 0.12 * h1(k * 3.7 + Y.ph + (roof ? 5 : 0))) * mottle(p, 1.3, Y.ph));
          if (H.worn && h1(Math.floor(a * 1.9) * 2.3 + Math.floor(y * 1.4) * 5.9 + Y.ph) > 0.8) c = mix(c, hex("#6e5f50"), 0.6);
          return mix(c, hex("#6f6048"), 0.65 * (1 - smooth(0, 0.42, y)));
        },
        bulge = (s: number, y: number) => -0.09 * Math.sin(clamp(y / wall) * Math.PI) - 0.02 * Math.sin((s / r) * 14);
      walled(Y, W, [{ s: 0, y: 0.1, w: 0.92, h: 1.38, door }], -0.12, () => wall, bulge, (p, s, y) => cloth(p, (s / r) % TAU, y, false), { step: (TAU * r) / n, deep: 0.06, wood: tone(door, 0.85) });
      // the roof: over the poles, a little slack between them, its hem hanging over the wall
      const roof = (a: number, t0: number): V3 => {
        const t = clamp(t0),
          rr = lerp(r + 0.13, 0.42, t),
          y = lerp(wall - 0.14, peak, t ** 0.92) - 0.035 * Math.sin(t * Math.PI) * (1 + Math.cos(a * 18));
        return spin([Math.cos(a) * rr, y, Math.sin(a) * rr]);
      };
      sheet(Y.m, breaks(0, TAU, TAU / n), [0, 0.07, ...(Y.detail ? [0.3, 0.62] : [0.5]), 1], roof, (a) => norm(along(UP, azel(a + turn, 0), 0.5)), (p, a, t) => (t < 0.05 ? tone(cloth(p, a, 1, true), 0.8) : cloth(p, a, p[1], true)));
      // the ring at its top, half of it covered by a flap
      const top: V3 = spin([0, peak, 0]);
      turned(Y, top, [[0.46, -0.04], [0.46, 0.07], [0.3, 0.11]], [6, 10, 16][Y.detail], () => tone(door, 0.8));
      quad(Y.m, Array.from({ length: 8 }, (_, i) => along(along(top, UP, 0.07), azel((i / 8) * TAU, 0), 0.34)), UP, hex("#242220"));
      quad(Y.m, [along(top, azel(turn + 1.4, 0), 0.6, UP, 0.02), along(top, azel(turn + 2.4, 0), 0.62, UP, 0.0), along(top, azel(turn + 3.9, 0), 0.62, UP, 0.0), along(top, azel(turn + 4.9, 0), 0.6, UP, 0.02), along(top, UP, 0.19)], UP, tone(felt, 0.86));
      if (Y.detail) {
        // ropes round it, and over it
        for (const y of [0.42, 0.92, 1.3]) sheet(Y.m, breaks(0.5 / r, TAU - 0.5 / r, TAU / n), [0, 1], (a, v) => { const y1 = y + 0.05 * v; return along(spin([Math.cos(a) * r, y1, Math.sin(a) * r]), azel(a + turn, 0), 0.025 - bulge(a * r, y1)); }, (a) => azel(a + turn, 0), () => rope);
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 8) * TAU;
          sheet(Y.m, [-1, 1], [0.03, 0.35, 0.68, 0.98], (u, t) => along(roof(a + (u * 0.022) / lerp(1, 0.2, t), t), UP, 0.035), () => UP, () => rope);
        }
        // the frame of the door, and its sill
        const f = (z: number, y: number, out: number) => spin([r + 0.03 + out, y, z]);
        for (const z of [-0.52, 0.52]) timber(Y, f(z, 0, 0), f(z, 1.56, 0), 0.13, 0.13, tone(door, 0.78), azel(turn, 0));
        timber(Y, f(-0.62, 1.58, 0.02), f(0.62, 1.58, 0.02), 0.16, 0.15, tone(door, 0.84));
        timber(Y, f(-0.6, 0.06, 0.04), f(0.6, 0.06, 0.04), 0.2, 0.1, hex("#6b6054"));
      }
      return { wall, peak, spin };
    },
    { peak, spin } = one(0, 0, H.r, hex(H.felt), hex(H.door), 0);
  if (Y.detail || habit === 3) stick(Y, spin([0.12, peak - 0.1, 0.1]), spin([0.13, peak + 0.62, 0.1]), 0.06, 0.055, hex("#3f3d3c"));
  if (Y.lit > h1(Y.ph)) {
    // light under the door's edge and through the ring
    const g = Array.from({ length: 6 }, (_, i) => Y.glow.v(along([0, peak + 0.085, 0], azel((i / 6) * TAU, 0), 0.26), hex("#c07a3a"), UP, 0, 1));
    for (let i = 1; i < 5; i++) Y.glow.tri(g[0], g[i], g[i + 1]);
  }
  if (H.more) one(-0.7, H.r + 1.75, 1.65, tone(hex(H.felt), 0.86), hex("#5c4a38"), 0.5);
  const grey = hex("#7d7264");
  if (H.porch) {
    // a cloth from the roof to two poles, and stays
    const c = hex("#8a7452"),
      at = (u: number, v: number): V3 => [lerp(H.r * 0.93, H.r + 2, u), lerp(1.98, 1.82, u) - 0.16 * Math.sin(u * Math.PI) - 0.07 * Math.cos(v * 1.4), v * 1.35];
    sheet(Y.m, breaks(0, 1, [0.5, 0.34, 0.2][Y.detail]), breaks(-1, 1, [1, 0.7, 0.4][Y.detail]), at, () => UP, (p, _u, v) => tone(mix(c, hex("#6a4a3c"), Math.abs(v) > 0.72 ? 0.7 : 0), mottle(p, 0.8, Y.ph)));
    for (const z of [-1, 1]) {
      stick(Y, [H.r + 1.98, 0, z * 1.33], [H.r + 1.98, 1.9, z * 1.33], 0.035, 0.03, grey);
      if (Y.detail) stick(Y, [H.r + 1.98, 1.85, z * 1.33], [H.r + 2.7, 0.02, z * 1.9], 0.012, 0.012, rope, { sides: 3 });
    }
  }
  if (H.pen)
    for (let i = 0; i < 9; i++) {
      const p = (k: number): V3 => { const a = 1.35 + (k / 9) * 3.3; return [-0.4 + Math.cos(a) * 2.6 * 1.0, 0, H.r + 1.5 + Math.sin(a - 0.75) * 1.9]; },
        [a, b] = [p(i), p(i + 1)];
      if (Y.detail < 2 && i % 2) stick(Y, a, along(a, UP, 1.05), 0.04, 0.035, grey);
      if (Y.detail === 2) for (let k = 0; k < 4; k++) stick(Y, mix(a, b, k / 4), along(mix(a, b, k / 4), UP, 1 + 0.15 * h1(i + k * 3)), 0.03, 0.022, tone(grey, 0.85 + 0.3 * h1(i * 4 + k)));
      for (const y of Y.detail ? [0.32, 0.62, 0.9] : [0.7]) timber(Y, along(a, UP, y), along(b, UP, y + 0.05 * (h1(i + y) - 0.5)), 0.04, 0.07, tone(grey, 0.9));
    }
  // dung and brushwood for the stove, and a tub
  const q = habit % 2 ? -1 : 1;
  if (!H.pen || q < 0) woodpile(Y, [0.7, 0, -q * (H.r + 0.55)], [-1, 0, 0], [0, 0, -q], 1.6, 0.62, hex("#5f5140"));
  if (Y.detail) turned(Y, [H.r + 0.35, 0, -q * 1.05], [[0.22, 0], [0.25, 0.25], [0.22, 0.5], [0.17, 0.46]], Y.detail === 2 ? 10 : 6, (p) => tone(hex("#6f5b44"), 0.85 + 0.3 * smooth(0, 0.5, p[1])));
  return built(Y, habit === 1 || habit === 5 ? [0, -1.7] : [0, 0]);
};

// ------------------------------------------------------------ the mud house

const mudhouse: Model = (seed, P) => {
  const Y = yard(seed, P),
    R = rng(seed * 577 + 41),
    habit = habitOf(seed),
    earth = hex(String(P.earth ?? "#8b7869")),
    pale = mix(earth, hex("#b3a08c"), 0.6),
    dark = mix(earth, hex("#5d4c42"), 0.7),
    wood = hex("#6e5d4c"),
    door = hex(["#5a6c70", "#74583e", "#6a7060", "#5f6f7c", "#7a5a44", "#66605a"][habit]),
    mud = (p: V3, y: number): V3 => {
      const streak = 0.5 + 0.5 * Math.sin(p[0] * 5.1 + p[2] * 4.3 + Y.ph) * Math.sin(p[0] * 1.7 - p[2] * 2.9);
      // splashed by the rain at its foot, washed pale at its top, a repair here and there
      let c = tone(mix(earth, pale, 0.35 * streak + 0.3 * smooth(1.6, 3.4, y)), mottle(p, 1.1, Y.ph));
      c = mix(c, dark, 0.6 * (1 - smooth(0, 0.55 + 0.25 * streak, y)));
      return c;
    },
    step = [2.6, 0.95, 0.42][Y.detail],
    room = (cx: number, cz: number, hx: number, hz: number, y0: number, h: number, holes: (W: Way) => Hole[], beams = true) => {
      const W = round(cx, cz, hx, hz, 0.35),
        top = (s: number) => y0 + h + 0.07 * Math.sin(s * 1.1 + Y.ph) + 0.05 * Math.sin(s * 2.7 + cx),
        lean = (s: number, y: number) => 0.055 * (y - y0) + 0.035 * Math.sin(s * 1.9 + y * 1.3 + Y.ph) * Math.sin(y * 2.1 + s * 0.7);
      walled(Y, W, holes(W), y0 - 0.15, top, lean, (p, _s, y) => mud(p, y), { step, deep: 0.28, wood });
      // the top of its wall, and the roof behind it
      const us = breaks(0, W.L, Y.detail ? step * 1.3 : 9, W.corners),
        rim = (s: number, v: number): V3 => {
          const { p, n } = W.at(s),
            t = top(s),
            [back, y] = [[0, 0], [0.12, 0.05], [0.3, 0.0], [0.32, -0.42]][Math.round(v)];
          return add([p[0], t + y, p[2]], mul(n, -lean(s, t) - back));
        };
      sheet(Y.m, us, Y.detail ? [0, 1, 2, 3] : [0, 2], (s, v) => { const a = Math.floor(clamp(v, 0, 2.999)); return mix(rim(s, a), rim(s, Math.min(3, a + 1)), clamp(v, 0, 3) - a); }, (s, v) => (v > 2.4 ? mul(W.at(s).n, -1) : UP), (p, _s, v) => (v > 2.5 ? tone(dark, 0.9) : tone(pale, 1.02)));
      const Q = us.slice(0, -1).map((s) => Y.m.v(add(rim(s, 3), [0, 0.02, 0]), mix(pale, dark, 0.35), UP, 0, 0.75)),
        mid = Y.m.v([cx, y0 + h - 0.36, cz], mix(pale, dark, 0.25), UP, 0, 0.85);
      Q.forEach((q, i) => Y.m.tri(q, Q[(i + 1) % Q.length], mid));
      // the ends of its roof beams
      if (beams && Y.detail)
        for (const s of [-1, 1])
          for (let i = 0, n = Math.round((2 * hz) / 0.8); i < n; i++) {
            const z = cz + lerp(-hz + 0.55, hz - 0.55, i / (n - 1)),
              y = y0 + h - 0.52 + 0.04 * h1(i + s),
              x = cx + s * (hx - 0.055 * h);
            stick(Y, [x - s * 0.1, y, z], [x + s * (0.28 + 0.14 * h1(i * 3 + s)), y - 0.02, z], 0.075, 0.07, tone(wood, 0.85), { cut: tone(wood, 1.25) });
          }
      return { W, roof: y0 + h - 0.36 };
    },
    /** A mud wall between places on the ground: thick at its foot, round on top. */
    bank = (ps: [number, number][], H: number, thick = 0.36) => {
      const L = ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0),
        ends = ps.map((_, i) => ps.slice(1, i + 1).reduce((s, p, k) => s + Math.hypot(p[0] - ps[k][0], p[1] - ps[k][1]), 0)),
        on = (s: number): [V3, V3] => {
          const i = Math.max(1, ends.findIndex((e) => e >= clamp(s, 0, L) - 1e-6)),
            [a, b] = [ps[i - 1], ps[i]],
            t = (clamp(s, 0, L) - ends[i - 1]) / (ends[i] - ends[i - 1]),
            d = norm([b[0] - a[0], 0, b[1] - a[1]]),
            // (mitred where it turns)
            next = ps[i + 1] && t > 0.999 ? norm([ps[i + 1][0] - b[0], 0, ps[i + 1][1] - b[1]]) : i > 1 && t < 0.001 ? norm([a[0] - ps[i - 2][0], 0, a[1] - ps[i - 2][1]]) : d,
            n = norm(cross(UP, norm(add(d, next))));
          return [[lerp(a[0], b[0], t), 0, lerp(a[1], b[1], t)], mul(n, 1 / Math.max(0.6, dot(n, norm(cross(UP, d)))))];
        },
        sec: [number, number][] = [[-0.5, -0.12], [-0.4, 0.55], [-0.33, 0.93], [0, 1], [0.33, 0.93], [0.4, 0.55], [0.5, -0.12]],
        use = Y.detail === 2 ? sec : Y.detail ? [sec[0], sec[2], sec[3], sec[4], sec[6]] : [sec[0], sec[2], sec[4], sec[6]],
        h = (s: number) => H * (1 + 0.05 * Math.sin(s * 1.7 + Y.ph) + 0.03 * Math.sin(s * 4.1)),
        at = (s: number, v: number): V3 => {
          const i = clamp(Math.floor(v), 0, use.length - 2),
            [o, y] = [0, 1].map((e) => lerp(use[i][e], use[i + 1][e], v - i)),
            [p, n] = on(s);
          return add([p[0], y * h(s), p[2]], mul(n, o * thick));
        };
      sheet(Y.m, breaks(0, L, step * 1.2, ends), use.map((_, i) => i), at, (s, v) => norm(along(mul(on(s)[1], v - (use.length - 1) / 2), UP, 0.6)), (p) => tone(mud(p, p[1] * 1.3), p[1] > 0.8 * H ? 1.06 : 1));
      for (const s of [0, L]) quad(Y.m, use.map((_, i) => at(s, i)), s ? sub(on(L)[0], on(L - 0.1)[0]) : sub(on(0)[0], on(0.1)[0]), mud(on(s)[0], 0.8));
    },
    ladder = (a: V3, b: V3) => {
      for (const z of [-0.22, 0.22]) stick(Y, add(a, [0, 0, z]), add(b, [0, 0, z * 0.85]), 0.035, 0.03, wood);
      const n = [0, 5, 9][Y.detail];
      for (let i = 0; i < n; i++) { const p = mix(a, b, (i + 0.6) / (n + 0.4)); stick(Y, add(p, [0, 0, -0.27]), add(p, [0, 0, 0.27]), 0.022, 0.022, tone(wood, 1.1), { sides: Y.detail === 2 ? 5 : 3 }); }
    },
    jar = (x: number, z: number, s: number) => Y.detail && turned(Y, [x, 0, z], [[0.13 * s, 0], [0.27 * s, 0.26 * s], [0.2 * s, 0.5 * s], [0.1 * s, 0.58 * s], [0.14 * s, 0.66 * s]], Y.detail === 2 ? 10 : 6, (p) => tone(hex("#845c48"), (0.8 + 0.35 * smooth(0, 0.5 * s, p[1])) * mottle(p, 0.3, Y.ph + s))),
    oven = (x: number, z: number, s: number) => {
      turned(Y, [x, 0, z], [[0.72 * s, -0.05], [0.72 * s, 0.35 * s], [0.5 * s, 0.8 * s], [0.12 * s, 0.98 * s], [0, 0.99 * s]], [7, 10, 18][Y.detail], (p) => mud(p, p[1] + 0.6));
      quad(Y.m, Array.from({ length: 7 }, (_, i): V3 => { const t = (i / 6) * Math.PI; return [x + 0.735 * s - 0.05 * s * Math.sin(t), 0.12 + Math.sin(t) * 0.36 * s, z + Math.cos(t) * 0.24 * s]; }), [1, 0, 0], hex("#231d1b"));
    };
  const small = { w: 0.5, h: 0.62 },
    dz = 1.1 * (R() < 0.5 ? 1 : -1),
    front = (W: Way, hz: number, y = 0.02): Hole[] => [{ s: place(W, "+x", dz), y, w: 0.95, h: 1.9, door }, { s: place(W, "+x", dz > 0 ? -hz * 0.5 : hz * 0.5), y: y + 1.15, ...small }],
    sides = (W: Way): Hole[] => [{ s: place(W, "+z", 0.3), y: 1.3, ...small }, { s: place(W, "-z", -0.4), y: 1.35, ...small }];
  if (habit === 0) {
    room(-1.6, 0, 2.2, 3.1, 0, 3.05, (W) => [...front(W, 3.1), ...sides(W)]);
    bank([[0.4, -2.9], [4.4, -3.1], [4.6, -0.9]], 1.55), bank([[4.6, 0.9], [4.5, 3.2], [0.4, 2.9]], 1.55);
    ladder([1.75, 0, -dz * 2], [0.42, 3.3, -dz * 2]), jar(1.0, dz + 0.85, 1), jar(1.35, dz + 1.3, 0.75), oven(3.4, -2.0, 0.95);
  } else if (habit === 1) {
    room(-0.6, 0, 1.9, 2.4, 0, 2.75, (W) => [...front(W, 2.4), { s: place(W, "-z", 0), y: 1.3, ...small }]);
    oven(2.3, -dz * 1.9, 1.1), jar(1.7, dz * 1.75, 1.05), bank([[1.3, -2.3], [2.6, -2.9], [4.1, -2.6]], 0.75, 0.3);
  } else if (habit === 2) {
    const { roof } = room(-1.2, 0, 2.4, 3.3, 0, 2.95, (W) => [...front(W, 3.3), ...sides(W)]);
    room(-2.2, dz > 0 ? 1.2 : -1.2, 1.35, 2.0, roof, 2.45, (W) => [{ s: place(W, "+x", 0.6), y: roof + 0.04, w: 0.85, h: 1.7, door: tone(door, 0.9) }, { s: place(W, "+x", -0.9), y: roof + 1, w: 0.45, h: 0.5 }, { s: place(W, "+z", 0), y: roof + 1, w: 0.45, h: 0.5 }, { s: place(W, "-z", 0), y: roof + 1, w: 0.45, h: 0.5 }]);
    ladder([2.6, 0, -dz * 2.1], [1.2, 3.25, -dz * 2.1]), jar(1.75, dz + 0.9, 1.1), jar(1.7, dz * 0.2, 0.8);
  } else if (habit === 3) {
    room(-2, -0.8, 1.9, 3.0, 0, 3.0, (W) => [...front(W, 3), { s: place(W, "-z", 0), y: 1.3, ...small }]);
    room(0.9, 3.1, 2.6, 1.5, 0, 2.5, (W) => [{ s: place(W, "-z", 0.5), y: 0.02, w: 0.9, h: 1.75, door: tone(door, 0.85) }, { s: place(W, "+x", 0), y: 1.1, ...small }, { s: place(W, "+z", 0.5), y: 1.2, ...small }]);
    bank([[-0.1, -3.6], [3.6, -3.7], [3.75, -1.1]], 1.45), bank([[3.7, 0.5], [3.6, 1.8]], 1.45), jar(0.7, -2.6, 1), jar(1.15, -2.9, 0.7), oven(2.7, -2.7, 0.8);
  } else if (habit === 4) {
    room(-1.9, 0, 1.9, 2.9, 0, 2.9, (W) => [...front(W, 2.9), ...sides(W)]);
    // a shade of poles and brush before its door
    const reed = hex("#8c7a58");
    for (const [x, z] of [[2.5, -2.3], [2.6, 0], [2.5, 2.4]]) stick(Y, [x, 0, z], [x - 0.05, 2.35, z], 0.07, 0.055, wood);
    timber(Y, [2.48, 2.38, -2.6], [2.48, 2.38, 2.7], 0.11, 0.11, wood);
    for (let i = 0, n = [0, 5, 7][Y.detail]; i < n; i++) stick(Y, [-0.2, 2.56, lerp(-2.4, 2.5, i / (n - 1))], [2.95, 2.45, lerp(-2.4, 2.5, i / (n - 1))], 0.045, 0.04, tone(wood, 0.9));
    const mat = (u: number, v: number): V3 => [lerp(-0.12, 2.85, u), 2.66 - 0.08 * u + 0.03 * Math.sin(v * 9 + u * 5), v * 2.55 + 0.05];
    sheet(Y.m, breaks(0, 1, [1, 0.5, 0.25][Y.detail]), breaks(-1, 1, [2, 0.4, 0.14][Y.detail]), mat, () => UP, (_p, _u, v) => tone(reed, 0.8 + 0.4 * h1(Math.round(v * 7) * 1.7 + Y.ph)));
    for (let i = 0, n = [6, 34, 130][Y.detail]; i < n; i++) {
      const p = mat(0.97, lerp(-1, 1, (i + 0.5) / n));
      dab(Y.m, along(p, UP, 0.03), add(p, [0.16 + 0.22 * h1(i), -0.12 - 0.14 * h1(i * 3), 0.1 * (h1(i * 7) - 0.5)]), [0, 0, 1], 5.1 / n, norm([0.6, 1, 0]), tone(reed, 0.85), tone(reed, 1.05));
    }
    jar(0.6, dz + 0.9, 1), jar(0.5, dz + 1.4, 0.8), oven(2.3, -3.7, 0.95);
  } else {
    room(-1.5, -0.6, 2.0, 2.7, 0, 2.85, (W) => [...front(W, 2.7), { s: place(W, "-z", 0), y: 1.3, ...small }]);
    // a round store with a hat of straw, up on stones
    const c: V3 = [-0.6, 0, 4.0],
      straw = hex("#8d7a55");
    for (let i = 0; i < (Y.detail ? 5 : 3); i++) chunk(Y.m, add(c, mul(azel(i * 1.26, 0), 0.72)), [0.2, 0.34, 0.2], i + 3, hex("#7c746a"), Y.detail < 2);
    turned(Y, add(c, [0, 0.3, 0]), [[1.02, 0], [1.16, 0.7], [1.1, 1.5], [0.96, 1.95]], [8, 12, 22][Y.detail], (p) => mud(p, p[1] + 0.3));
    const n = [9, 26, 90][Y.detail],
      rows = [0, 2, 4][Y.detail];
    turned(Y, add(c, [0, 2.12, 0]), [[1.5, 0], [0.8, 0.85], [0.03, 1.5]], [8, 12, 20][Y.detail], (p) => tone(straw, (Y.detail ? 0.74 : 0.95) * mottle(p, 0.5, Y.ph)));
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (j % 2) + 0.4 * h1(i + j * 9)) / n) * TAU,
        t = j / rows,
        q = (k: number, y: number): V3 => add(c, [Math.cos(a) * 1.5 * (1 - k) + 0.001, 2.15 + 1.5 * k + y, Math.sin(a) * 1.5 * (1 - k)]);
      dab(Y.m, q(Math.min(0.97, t + 1.1 / rows), 0.1), q(t - 0.09 - 0.05 * h1(i * 3 + j), 0.04), azel(a + 1.57, 0), (TAU * 1.5 * (1 - t * 0.6)) / n, norm(along(UP, azel(a, 0), 0.9)), tone(straw, 0.9 + 0.2 * h1(i * 5 + j)), tone(straw, 0.8 + 0.4 * h1(i * 7 + j)));
    }
    quad(Y.m, [[c[0] + 1.17, 1.05, c[2] - 0.25], [c[0] + 1.17, 1.05, c[2] + 0.25], [c[0] + 1.15, 1.65, c[2] + 0.23], [c[0] + 1.15, 1.65, c[2] - 0.23]], [1, 0, 0], hex("#4a3a2e"));
    jar(1.0, dz + 0.5, 1), jar(1.3, dz + 1.0, 0.75), bank([[0.6, -3.2], [3.2, -3.4], [3.4, -1.7]], 1.2);
  }
  return built(Y);
};

// ------------------------------------------------------------ the tent of hides

const hidetent: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    hides = colours("#66574b", "#7a6b5b", "#8f8170", "#54483f", "#a09381"),
    wood = hex("#75675a"),
    cone = (cx: number, cz: number, r: number, h: number, o: { poles?: number; long?: number; low?: number; dark?: boolean } = {}) => {
      const n = o.poles ?? 11,
        long = o.long ?? 0,
        k = [n, n * 2, n * 4][Y.detail],
        // where a line up its side is: a long one has a ridge between two half cones
        mid = (a: number): number => (long ? clamp(Math.sin(a) * 1.6, -1, 1) * long : 0),
        at = (a: number, t0: number, off = 0): V3 => {
          const t = clamp(t0),
            slack = 1 - 0.05 * Math.sin(t * Math.PI) * (0.5 - 0.5 * Math.cos(a * n)),
            rr = (o.low ? r * Math.sqrt(Math.max(0, 1 - (t * 0.98) ** 2.2)) : r * lerp(1, 0.075, t)) * slack + off;
          return [cx + Math.cos(a) * rr, h * t, cz + Math.sin(a) * rr + mid(a) * (long ? 1 : 0)];
        },
        skin = (p: V3, a: number, t: number): V3 => {
          // skins sewn in rows, each its own brown; smoke has blackened the top
          const row = Math.floor(t * 3.4),
            i = Math.floor(((a + row * 0.9) / TAU) * (6 - row)),
            c = tone(hides[Math.floor(h1(i * 3.3 + row * 7.1 + Y.ph + cx) * 5)], mottle(p, 0.7, Y.ph));
          return mix(mix(c, hex("#2f2a27"), 0.7 * smooth(0.72, 1, t)), hex("#57503f"), 0.5 * (1 - smooth(0, 0.12, t)));
        };
      sheet(Y.m, breaks(0, TAU, TAU / k), breaks(0, 1, [0.34, 0.2, 0.1][Y.detail]), at, (a, t) => norm(along(azel(a, 0), UP, 0.4 + t)), skin, { open: (p) => 0.6 + 0.35 * smooth(0, 0.5, p[1]) });
      if (Y.detail)
        for (let row = 1; row < 4; row++) {
          // the seams
          const t = row / 3.4;
          sheet(Y.m, breaks(0, TAU, TAU / k), [0, 1], (a, v) => at(a, t + 0.012 * v, 0.012), (a) => azel(a, 0.4), () => hex("#3d342d"));
        }
      if (!o.low)
        for (let i = 0; i < n; i++) {
          // its poles cross and stand out of the top
          const a = ((i + 0.5) / n) * TAU,
            c: V3 = [cx, 0, cz + mid(a) * (long ? 1 : 0)],
            e = (0.32 + 0.3 * h1(i * 3.1 + Y.ph)) * (h / 4);
          if (!Y.detail && i % 2) continue;
          stick(Y, add(c, [Math.cos(a) * r * 0.1, h * 0.95, Math.sin(a) * r * 0.1]), add(c, [-Math.cos(a) * e * 0.55, h + e, -Math.sin(a) * e * 0.55]), 0.04, 0.026, tone(wood, 0.85 + 0.3 * h1(i)), { sides: Y.detail === 2 ? 5 : 3 });
        }
      // the way in: a slit of dark, a skin thrown back from it
      const w = o.low ? 0.3 : 0.23,
        tall_ = o.low ? 0.62 : 0.44,
        A = at(-w, 0.02, 0.03),
        B = at(w, 0.02, 0.03),
        C = at(0.02, tall_, 0.035),
        lit = h1(Y.ph + cx * 3) < Y.lit;
      if (lit) {
        const g = [A, B, C].map((p, i) => Y.glow.v(p, hex(i < 2 ? "#b46a2e" : "#6d3a1c"), [1, 0, 0], 0, 1));
        Y.glow.tri(g[0], g[1], g[2]);
      } else quad(Y.m, [A, B, C], [1, 0, 0], colours("#1f1b19", "#1f1b19", "#15110f"), 0.3);
      quad(Y.m, [along(B, UP, 0.02), at(w * 2.3, 0.03, 0.16), at(w * 1.5, tall_ * 0.62, 0.12), C], [1, 0.2, 0.6], colours("#8f7e6a", "#7f6f5d", "#a09078", "#8a7a66"));
      // stones on its hem
      const s = [0, 9, 20][Y.detail] * (r > 1.7 ? 1 : 0.6);
      for (let i = 0; i < s; i++) {
        const a = ((i + 0.35 * h1(i * 5.1)) / s) * TAU,
          q = at(a, 0, 0.08);
        if (Math.cos(a) > 0.93) continue;
        chunk(Y.m, [q[0], 0.05, q[2]], [0.12 + 0.09 * h1(i * 3), 0.1 + 0.05 * h1(i * 7), 0.13], i + seed * 9, tone(hex("#77736c"), 0.85 + 0.3 * h1(i * 9)), Y.detail < 2);
      }
      return at;
    },
    /** Skins and strips of meat on a pole between two pairs of crossed sticks. */
    rack = (a: V3, b: V3) => {
      const d = norm(sub(b, a)),
        n = norm(cross(UP, d)),
        [p, q] = [along(a, UP, 1.55), along(b, UP, 1.55)];
      for (const e of [a, b]) for (const s of [-1, 1]) stick(Y, along(e, n, s * 0.5), along(along(e, UP, 1.75), n, -s * 0.08), 0.035, 0.025, wood);
      stick(Y, along(p, d, -0.2), along(q, d, 0.2), 0.03, 0.026, wood);
      const L = len(sub(b, a)),
        k = [2, 5, 9][Y.detail];
      for (let i = 0; i < k; i++) {
        const c = mix(p, q, (i + 0.5) / k),
          w = (L / k) * (0.5 + 0.35 * h1(i * 3 + Y.ph)),
          h = 0.55 + 0.6 * h1(i * 7 + Y.ph),
          col = i % 3 === 1 ? hex("#6b4038") : hides[i % 5];
        for (const s of [-1, 1]) sheet(Y.leaf, breaks(-1, 1, [2, 1, 0.5][Y.detail]), breaks(0, 1, [1, 0.5, 0.34][Y.detail]), (u, v) => along(along(c, d, u * w * 0.5 * (1 - 0.25 * v + 0.08 * Math.sin(v * 7 + i))), UP, 0.03 - v * h * (1 - 0.12 * u * u), n, s * (0.03 + 0.05 * v)), () => mul(n, s), (x) => tone(col, mottle(x, 0.4, i)), { wind: (_u, v) => 0.55 * v });
      }
    },
    sledge = (c: V3, yaw: number, up: number) => {
      const d = azel(yaw, up),
        n = azel(yaw + Math.PI / 2, 0),
        u = norm(cross(n, d));
      for (const s of [-1, 1]) {
        timber(Y, along(c, n, s * 0.3), along(along(c, n, s * 0.3), d, 1.9), 0.05, 0.08, wood, u);
        timber(Y, along(along(c, n, s * 0.3), d, 1.9), along(along(along(c, n, s * 0.3), d, 2.2), u, 0.22), 0.05, 0.07, wood, u);
        if (Y.detail) for (let i = 0; i < 4; i++) stick(Y, along(along(c, n, s * 0.3), d, 0.15 + i * 0.5), along(along(along(c, n, s * 0.26), d, 0.15 + i * 0.5), u, 0.24), 0.02, 0.02, wood);
        timber(Y, along(along(along(c, n, s * 0.26), u, 0.26), d, 0.05), along(along(along(c, n, s * 0.26), u, 0.26), d, 1.85), 0.045, 0.05, tone(wood, 1.05), u);
      }
      for (let i = 0, k = [3, 5, 8][Y.detail]; i < k; i++) { const e = along(along(c, u, 0.29), d, lerp(0.1, 1.8, i / (k - 1))); timber(Y, along(e, n, -0.33), along(e, n, 0.33), 0.09, 0.025, tone(wood, 0.95 + 0.15 * h1(i)), u); }
    };
  if (habit === 1) cone(0, 0, 2.05, 3.7), cone(-0.9, 3.35, 1.35, 2.35, { poles: 8 });
  else if (habit === 2) cone(0, 0, 2.0, 3.0, { long: 1.5, poles: 13 });
  else if (habit === 3) {
    cone(0, 0, 2.4, 2.05, { low: 1, poles: 9 }), rack([1.9, 0, -3.3], [-0.6, 0, -3.6]);
    for (let i = 0, n = [8, 14, 26][Y.detail]; i < n; i++) { const a = 0.5 + (i / n) * 5.3, r = Y.detail ? 0.3 : 0.6; chunk(Y.m, [Math.cos(a) * 2.48, 0.1, Math.sin(a) * 2.48], [r, 0.2, r], i + 70, tone(hex("#55573c"), 0.8 + 0.3 * h1(i)), Y.detail < 2); } // turves round its foot
  } else cone(0, 0, [2.1, 0, 0, 0, 2.2, 1.9][habit], [4.3, 0, 0, 0, 4.0, 3.6][habit]);
  if (habit === 4) rack([1.7, 0, 2.9], [-1.0, 0, 3.4]);
  if (habit === 5) sledge([1.5, 0.02, -2.1], 2.75, 0), sledge([-0.4, 0.02, 2.75], 0.15, 0);
  if (habit === 0 || habit === 2) sledge([0.9, 0.05, -2.35 - (habit ? 1.2 : 0)], 3.0, 0);
  // a ring of stones for the fire, outside
  if (Y.detail) for (let i = 0; i < 8; i++) chunk(Y.m, [3.7 + Math.cos(i * 0.785) * 0.42, 0.04, 0.6 + Math.sin(i * 0.785) * 0.42], [0.13, 0.12, 0.12], i + 40, tone(hex("#5e5a56"), 0.8 + 0.3 * h1(i)), Y.detail < 2);
  if (Y.detail) quad(Y.m, Array.from({ length: 7 }, (_, i): V3 => [3.7 + Math.cos(i * 0.9) * 0.33, 0.035, 0.6 + Math.sin(i * 0.9) * 0.33]), UP, hex("#2b2826"));
  return built(Y, habit === 1 ? [-0.7, -1.3] : [0, 0]);
};

// ------------------------------------------------------------ the cabin under turf

/** What a log house is built with. `gable`: its door is in the gable (the ridge along x), else in its long side (the ridge along z). */
export interface Logs {
  gable: number;
  wood: V3[];
  cut: V3;
  /** How high its floor is. */
  base: number;
  door: V3;
  seed: number;
}
/** Walls of logs, roofs of turf, a chimney of stones: the parts of a log house, set by its own directions (`U`: along its ridge, up, across it). */
export function logKit(Y: Yard, K: Logs) {
  const { wood, cut, base, door, seed } = K,
    r = 0.135,
    // the house in its own directions: `l` along its ridge, `w` across it; the ridge along z, or along x with the door in the gable
    U = (l: number, y: number, w: number): V3 => (K.gable ? [l, y, w] : [w, y, l]),
    dir = (l: number, y: number, w: number) => norm(U(l, y, w)),
    bark = (k: number, p: V3) => tone(ramp(wood, 0.3 + 0.5 * h1(k * 3.7 + Y.ph)), 0.95 + 0.1 * Math.sin(p[0] * 3 + p[2] * 4 + k)),
    /** One wall of logs, from `a` to `b` on the ground, looking to `n`. `top`: how high it is; `half`: whether its logs lie half a log up from its neighbours'. */
    logs = (a: V3, b: V3, n: V3, y0: number, H: number, half: boolean, holes: Hole[], gable = 0) => {
      const d = norm(sub(b, a)),
        L = len(sub(b, a)),
        N = Y.detail ? Math.round((H + gable) / (2 * r * 0.94)) : Math.round((H + gable) / (4 * r * 0.94)),
        pitch = (H + gable) / N,
        rr = pitch / 1.88,
        fac = [1, 2, 4][Y.detail];
      for (let i = 0; i < N; i++) {
        const y = y0 + (i + 0.5) * pitch + (half && Y.detail ? pitch * 0.25 : 0),
          up = y - y0 - H,
          // in the gable they grow shorter
          inset = up > 0 ? ((up + rr * 0.6) / gable) * (L / 2) : 0,
          over = up > 0 ? 0 : 0.24 + 0.1 * h1(i * 3.1 + a[0] + a[2]),
          [s0, s1] = [inset - over, L - inset + over];
        if (s1 - s0 < 0.3) continue;
        const gaps = holes.filter((h) => y > h.y - rr * 0.5 && y < h.y + h.h + rr * 0.5).map((h) => [h.s - h.w / 2, h.s + h.w / 2]).sort((p, q) => p[0] - q[0]),
          runs: [number, number][] = [];
        let s = s0;
        for (const [g0, g1] of gaps) runs.push([s, g0]), (s = g1);
        runs.push([s, s1]);
        for (const [q0, q1] of runs) {
          if (q1 - q0 < 0.05) continue;
          const at = (t: number, k: number): [V3, V3] => {
              const e = lerp(-1.35, 1.35, k / fac),
                o = norm(along(mul(n, Math.cos(e)), UP, Math.sin(e)));
              return [add(along(add(a, [0, y, 0]), d, t), mul(o, rr)), o];
            },
            ring = (t: number) => Array.from({ length: fac + 1 }, (_, k) => { const [p, o] = at(t, k); return Y.m.v(p, tone(bark(i * 7 + a[0], p), k === 0 ? 0.62 : k === fac ? 1.06 : 1), fac === 1 ? n : o, 0, 0.85); }),
            A = ring(q0),
            B = ring(q1);
          for (let k = 0; k < fac; k++) Y.m.quad(A[k], B[k], B[k + 1], A[k + 1]);
          // cut ends, pale, where the corner is notched
          if (Y.detail && up <= 0) for (const [t, sg] of [[q0, -1], [q1, 1]] as [number, number][]) if (t === s0 || t === s1) quad(Y.m, Array.from({ length: Y.detail === 2 ? 7 : 5 }, (_, k): V3 => { const e = (k / (Y.detail === 2 ? 7 : 5)) * TAU; return add(along(add(a, [0, y, 0]), d, t), add(mul(n, Math.cos(e) * rr), [0, Math.sin(e) * rr, 0])); }), mul(d, sg), tone(cut, 0.75 + 0.35 * h1(i * 5 + sg)));
        }
      }
      // moss in the chinks: what is seen between them
      const ps = gable ? [a, b, add(b, [0, H, 0]), add(mix(a, b, 0.5), [0, H + gable, 0]), add(a, [0, H, 0])] : [a, b, add(b, [0, H, 0]), add(a, [0, H, 0])];
      if (!holes.length) quad(Y.m, ps.map((p) => along(add(p, [0, y0, 0]), n, -0.02)), n, hex("#3f3a2f"), 0.4);
      else {
        const e = [0, ...holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2]).sort((p, q) => p - q), L];
        for (let i = 0; i + 1 < e.length; i += 2) quad(Y.m, [e[i], e[i + 1]].flatMap((s, k) => (k ? [y0 + H, y0] : [y0, y0 + H]).map((y) => along(add(along(a, d, s), [0, y, 0]), n, -0.02))), n, hex("#3f3a2f"), 0.4);
        if (gable) quad(Y.m, [add(a, [0, H + y0, 0]), add(b, [0, H + y0, 0]), add(mix(a, b, 0.5), [0, H + gable + y0, 0])].map((p) => along(p, n, -0.02)), n, hex("#3f3a2f"), 0.4);
      }
      for (const h of holes) {
        const q = (s: number, y: number, o: number): V3 => along(add(along(a, d, h.s + s), [0, y, 0]), n, o),
          [w, y1] = [h.w / 2, h.y + h.h];
        if (h.door) {
          const k = [1, 2, 5][Y.detail];
          for (let i = 0; i < k; i++) quad(Y.m, [q(lerp(-w, w, i / k) + 0.005, h.y, 0.01), q(lerp(-w, w, (i + 1) / k) - 0.005, h.y, 0.01), q(lerp(-w, w, (i + 1) / k) - 0.005, y1, 0.01), q(lerp(-w, w, i / k) + 0.005, y1, 0.01)], n, tone(h.door, 0.85 + 0.28 * h1(i * 3.3 + Y.ph)), 0.7);
          if (Y.detail) for (const t of [0.2, 0.75]) timber(Y, q(-w + 0.04, lerp(h.y, y1, t), 0.03), q(w - 0.04, lerp(h.y, y1, t), 0.03), 0.04, 0.09, tone(h.door, 0.7));
        } else {
          if (h1(h.s * 5 + h.y + n[0] * 3 + Y.ph) < Y.lit) { const g = [q(-w, h.y, 0), q(w, h.y, 0), q(w, y1, 0), q(-w, y1, 0)].map((x, i) => Y.glow.v(x, hex(i < 2 ? "#a8622a" : "#cf8a42"), n, 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); }
          else quad(Y.m, [q(-w, h.y, 0), q(w, h.y, 0), q(w, y1, 0), q(-w, y1, 0)], n, colours("#22272b", "#22272b", "#46525a", "#46525a"), 0.6);
          if (Y.detail) timber(Y, q(0, h.y, 0.02), q(0, y1, 0.02), 0.04, 0.04, tone(cut, 0.9), n), timber(Y, q(-w, (h.y + y1) / 2, 0.02), q(w, (h.y + y1) / 2, 0.02), 0.04, 0.04, tone(cut, 0.9), n);
        }
        if (Y.detail) {
          for (const s of [-1, 1]) timber(Y, q(s * (w + 0.05), h.y - 0.05, 0.1), q(s * (w + 0.05), y1 + 0.05, 0.1), 0.13, 0.1, tone(cut, 0.78), n);
          timber(Y, q(-w - 0.16, y1 + 0.08, 0.11), q(w + 0.16, y1 + 0.08, 0.11), 0.12, 0.15, tone(cut, 0.74));
        }
      }
    },
    /** One slope of the roof: turf on bark on boards, from the ridge `y1` down to the eaves. */
    turf = (l0: number, l1: number, s: number, w1: number, y0: number, y1: number, sag: number) => {
      const thick = 0.24,
        at = (l: number, t: number): V3 => U(lerp(l0, l1, l), lerp(y1, y0, t) + 0.05 * Math.sin(l * 7 + t * 5 + Y.ph + s) * (1 - Math.abs(2 * l - 1) * 0.5) - sag * Math.sin(l * Math.PI) * (1 - 0.5 * t) + thick, s * w1 * t),
        n = dir(0, w1, s * (y1 - y0)),
        green = colours("#3f4a2a", "#5a6636", "#787a45", "#8b7f52"),
        col = (p: V3): V3 => tone(ramp(green, 0.5 + 0.4 * Math.sin(p[0] * 1.3 + p[2] * 1.7 + Y.ph) * Math.sin(p[2] * 1.1 - p[0] * 0.6 + Y.ph * 2)), 0.95),
        st = [0.5, 0.25, 0.1][Y.detail];
      sheet(Y.m, breaks(0, 1, st), breaks(0, 1, st * 1.4), at, () => n, (p) => col(p));
      // its cut edges, and the log that holds it at the eaves
      const e = (l: number, t: number, k: number): V3 => { const p = at(l, t); return [p[0], p[1] - thick * k, p[2]]; },
        earth = hex("#4c4032");
      for (let i = 0, k = [1, 3, 8][Y.detail]; i < k; i++) {
        const [a, b] = [i / k, (i + 1) / k];
        quad(Y.m, [e(a, 1, 0), e(b, 1, 0), e(b, 1, 1), e(a, 1, 1)], dir(0, 0, s), [tone(col(e(a, 1, 0)), 0.85), tone(col(e(b, 1, 0)), 0.85), earth, earth]);
        for (const l of [0, 1]) quad(Y.m, [e(l, a, 0), e(l, b, 0), e(l, b, 1), e(l, a, 1)], dir(l ? 1 : -1, 0, 0), [tone(col(e(l, a, 0)), 0.85), tone(col(e(l, b, 0)), 0.85), earth, earth]);
      }
      if (Y.detail) {
        stick(Y, add(e(-0.01, 1, 0.75), dirs(s, 0.08)), add(e(1.01, 1, 0.75), dirs(s, 0.08)), 0.09, 0.08, wood[1], { cut });
        // bark, white along the edge under it; and the boards of the gable
        for (const l of [-0.006, 1.006]) timber(Y, e(l, 0, 1.25), e(l, 1, 1.25), 0.05, 0.2, tone(wood[2], 0.95), n);
        quad(Y.m, [e(0, 1, 0.98), e(1, 1, 0.98), add(e(1, 1, 1.12), dirs(s, 0.12)), add(e(0, 1, 1.12), dirs(s, 0.12))], dir(0, 0.6, s), hex("#a9a294"));
      }
      // (its under side)
      quad(Y.m, [e(0, 0, 1), e(1, 0, 1), e(1, 1, 1), e(0, 1, 1)], mul(n, -1), tone(wood[0], 0.8), 0.3);
      const blades = Math.round([26, 190, 900][Y.detail] * ((l1 - l0) * w1) / 17),
        big = [0.42, 0.3, 0.2][Y.detail];
      for (let i = 0; i < blades; i++) {
        const [a, b, c, f] = [1, 2, 3, 4].map((k) => h1(i * 1.37 + k * 5.7 + s * 3 + Y.ph)),
          // thickest along its edges, where nobody has trodden or cut it
          t = i % 4 ? b : 0.97 + 0.03 * b,
          p = add(at(a, t), [0, -0.02, 0]),
          h = big * (0.6 + 0.8 * c),
          g = col(p),
          flower = Y.detail && f > 0.965;
        dab(Y.leaf, p, add(p, add(mul(n, h), add(dirs(s, (t > 0.9 ? 0.5 : 0.15) * h), U((c - 0.5) * h * 0.7, 0, 0)))), azel(f * 6.28, 0), h * [0.75, 0.42, 0.24][Y.detail], n, tone(g, 0.85), flower ? hex("#c9c0a0") : mix(tone(g, 1.15), hex("#a09a62"), 0.5 * f), 0, 0.6);
      }
    },
    dirs = (s: number, k: number): V3 => U(0, 0, s * k),
    /** Four walls and a roof about (l, w): how long, how wide, how high. */
    cabin = (l: number, L: number, W: number, y0: number, H: number, rise: number, holes: { front: Hole[]; back?: Hole[]; end0?: Hole[]; end1?: Hole[] }, o: { over0?: number; over1?: number; sag?: number } = {}) => {
      const [a, b, w] = [l - L / 2, l + L / 2, W / 2];
      logs(U(a, 0, w), U(b, 0, w), dir(0, 0, 1), y0, H, false, holes.front);
      logs(U(a, 0, -w), U(b, 0, -w), dir(0, 0, -1), y0, H, false, holes.back ?? []);
      logs(U(b, 0, -w), U(b, 0, w), dir(1, 0, 0), y0, H, true, holes.end1 ?? [], rise);
      logs(U(a, 0, -w), U(a, 0, w), dir(-1, 0, 0), y0, H, true, holes.end0 ?? [], rise);
      const e = 0.5;
      for (const s of [-1, 1]) turf(a - (o.over0 ?? 0.45), b + (o.over1 ?? 0.45), s, w + e, y0 + H - (rise * e) / w + 0.04, y0 + H + rise + 0.04, o.sag ?? 0.05);
      timber(Y, U(a - (o.over0 ?? 0.45) - 0.02, y0 + H + rise - 0.06, 0), U(b + (o.over1 ?? 0.45) + 0.02, y0 + H + rise - 0.06, 0), 0.2, 0.22, wood[1]);
    },
    chimney = (l: number, w: number, y0: number, y1: number) => {
      const rows = [1, 4, 7][Y.detail];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < (Y.detail ? 4 : 1); i++) {
          const y = lerp(y0, y1, (j + 0.5) / rows),
            q = Y.detail ? 0.16 : 0,
            c = U(l + (i % 2 ? q : -q) * (j % 2 ? 1.1 : 0.9), y, w + (i > 1 ? q : -q)),
            e = 0.9 + 0.2 * h1(i * 3 + j * 7 + Y.ph);
          chunk(Y.m, c, [Y.detail ? 0.27 * e : 0.46, (y1 - y0) / rows / 1.45, Y.detail ? 0.27 * e : 0.46], i * 3 + j * 11 + seed, tone(hex("#77736d"), 0.8 + 0.35 * h1(i * 5 + j * 3)), Y.detail < 2);
        }
    },
    win = (s: number, y = 0.85, w = 0.62, h = 0.6): Hole => ({ s, y: base + y, w, h }),
    way = (s: number): Hole => ({ s, y: base + 0.05, w: 0.9, h: 1.72, door });
  return { U, dir, logs, turf, cabin, chimney, win, way };
}

const logcabin: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    F = [
      { L: 6.6, W: 4.4, H: 2.15, gable: 0 },
      { L: 5.2, W: 4.0, H: 2.05, gable: 1, porch: 1 }, // the door in its gable, under the roof run forward
      { L: 7.6, W: 4.6, H: 2.2, gable: 0, shed: 1 }, // with a lower room at one end
      { L: 3.6, W: 3.2, H: 2.1, gable: 1, posts: 0.95 }, // a store, up on posts
      { L: 6.0, W: 4.2, H: 2.1, gable: 0, old: 1 }, // old and grey, sunk at one end
      { L: 5.8, W: 4.4, H: 2.15, gable: 1 },
    ][habit] as { L: number; W: number; H: number; gable: number; porch?: number; shed?: number; posts?: number; old?: number },
    wood = F.old ? colours("#5e5a55", "#77726a", "#8d877d") : [colours("#54463a", "#6d5c4b", "#857260"), colours("#5a4a3a", "#735f4a", "#8b775f"), colours("#4d4039", "#665549", "#7e6c5d")][habit % 3],
    cut = hex(F.old ? "#98917f" : "#a18a6a"),
    base = F.posts ?? 0.22,
    door = hex(["#5c4636", "#6a5644", "#4f5c58", "#5b4838", "#6b6154", "#6e4438"][habit]),
    { U, cabin, chimney, win, way } = logKit(Y, { gable: F.gable, wood, cut, base, door, seed });
  const { L, W, H } = F,
    rise = W * 0.27;
  // what it stands on
  for (const l of [-1, -0.33, 0.33, 1]) for (const w of [-1, 1]) {
    if (F.posts && Math.abs(l) < 0.5) continue;
    if (F.posts) stick(Y, U(l * (L / 2 - 0.2), -0.2, w * (W / 2 - 0.2)), U(l * (L / 2 - 0.2), base - 0.1, w * (W / 2 - 0.2)), 0.2, 0.13, wood[1]), Y.detail && chunk(Y.m, U(l * (L / 2 - 0.2), base - 0.05, w * (W / 2 - 0.2)), [0.36, 0.07, 0.36], 3 + l * 5 + w, hex("#7b7770"), Y.detail < 2);
    else chunk(Y.m, U((l * L) / 2, 0.06, (w * W) / 2), [0.32, 0.24, 0.32], 5 + l * 7 + w * 3, tone(hex("#77736c"), 0.95), Y.detail < 2);
  }
  if (F.gable) cabin(0, L, W, base, H, rise, { front: F.posts ? [] : [win(L * 0.5)], back: F.posts ? [] : [win(L * 0.4)], end1: F.posts ? [way(W / 2)] : [way(W * 0.62), win(W * 0.22, 0.9, 0.5, 0.55)] }, { over1: F.porch ? 1.7 : F.posts ? 0.8 : 0.5 });
  else cabin(0, L, W, base, H, rise, { front: [way(L * 0.56), win(L * 0.24), win(L * 0.84)], back: [win(L * 0.5)], end0: [win(W / 2)], end1: F.shed ? [] : [win(W / 2)] }, { sag: F.old ? 0.16 : 0.06 });
  if (F.porch) for (const s of [-1, 1]) {
    stick(Y, [L / 2 + 1.45, 0, s * (W / 2 - 0.1)], [L / 2 + 1.45, base + H - 0.05, s * (W / 2 - 0.1)], 0.11, 0.09, wood[2]);
    stick(Y, [L / 2, base + H, s * (W / 2 - 0.1)], [L / 2 + 1.7, base + H, s * (W / 2 - 0.1)], 0.11, 0.1, wood[1], { cut });
    if (Y.detail) timber(Y, [L / 2 + 1.45, base + 0.75, s * (W / 2 - 0.1)], [L / 2 + 0.1, base + 0.75, s * (W / 2 - 0.1)], 0.07, 0.08, wood[2]);
  }
  if (F.shed) cabin(L / 2 + 1.35, 2.5, W * 0.76, base, H * 0.76, rise * 0.76, { front: [], back: [], end1: [win(W * 0.38, 0.6, 0.5, 0.45)] }, { over0: -0.12 });
  if (F.posts) { for (let i = 0; i < 3; i++) timber(Y, [L / 2 + 0.75 - i * 0.26, 0.16 + i * 0.28, -0.55], [L / 2 + 0.75 - i * 0.26, 0.16 + i * 0.28, 0.55], 0.3, 0.09, wood[2]); }
  else chimney(F.gable ? -L * 0.22 : L * 0.12, 0.1, base + H + rise - 0.1, base + H + rise + 1.05);
  // firewood against a wall, a block to split it on, a stone at the door
  if (!F.posts) F.gable ? woodpile(Y, [L * 0.2, 0, -W / 2 - 0.62], [-1, 0, 0], [0, 0, -1], 1.9, 1.15, wood[0]) : woodpile(Y, [W / 2 + 0.62, 0, -L * 0.18], [0, 0, -1], [1, 0, 0], 1.7, 1.0, wood[0]);
  const at: V3 = F.gable ? [L / 2 + 0.75, 0, W * 0.12] : [W / 2 + 0.72, 0, L * 0.06];
  if (!F.posts) chunk(Y.m, [at[0], 0.03, at[2]], [0.5, 0.17, 0.55], 21 + seed, hex("#7d7972"), Y.detail < 2);
  if (Y.detail) stick(Y, [at[0] + 1.9, 0, at[2] + 1.6], [at[0] + 1.9, 0.5, at[2] + 1.6], 0.24, 0.22, wood[1], { sides: Y.detail === 2 ? 9 : 6, cut });
  return built(Y);
};

export const HOME_BUDGET: Record<string, number[]> = { ger: [500, 1700, 3500], mudhouse: [620, 1900, 4500], hidetent: [320, 1200, 3300], logcabin: [450, 2700, 7400] };
/** Where people live. */
export const HOMES: Record<string, Model> = { ger, mudhouse, hidetent, logcabin };
