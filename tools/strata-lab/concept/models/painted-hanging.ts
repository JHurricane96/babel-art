// The hanging green of a wet wall, made to be painted: where water seeps out along a bed of the rock grow moss and ferns, thick at the seep, and hang down from it in tongues, row over row, that thin out into loose tails.
// It is laid on whatever wall it is given (`hangings`), so that it grows out of the rock and does not stand before it; `hanggreen` is a piece of it on a wall of its own accord, for a cliff or an overhang.
import { Mesh, add, along, clamp, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { vnoise } from "../../vista/common";
import { colours, h1, habitOf } from "./painted-kit";
import type { Model } from "./types";

/** A place on the wall, `u` m along it and `y` m up: where the rock is, and which way is out. */
export type Wall = (u: number, y: number) => { p: V3; n: V3 };
/** A bed the water comes out of: from where to where along the wall, how high there, how far down its longest tongue hangs. */
export interface Seep { from: number; to: number; y: (u: number) => number; long: (u: number) => number }

/** Moss in the shade, ferns, the young ones in the light, and the bluish of what grows where it drips. */
const GREENS = colours("#1f4326", "#386b30", "#62913c", "#9db454"),
  COOL = hex("#37705a"),
  DRY = hex("#8d8440");

/** `bare`: where nothing may hang (before a mouth in the wall, say). `full`: how thickly it grows there (0 to 1): 1 a curtain with hardly a gap in it. `sunk`: how far its edges go into the wall (m): more where the wall is drawn more roughly than `W` knows it. `detail`: 0 to 2, or 3 where one passes some steps from it; it may differ along the wall. */
export function hangings(m: Mesh, W: Wall, seeps: Seep[], o: { seed: number; detail: number | ((u: number) => number); bare?: (u: number, y: number) => boolean; full?: (u: number) => number; sunk?: number }) {
  const { seed } = o,
    R = rng(seed * 733 + 11);
  let id = 0;
  seeps.forEach((S, k) => {
    // tongues side by side, broad and narrow, some grown together, bare rock between others
    const all: { u: number; w: number; L: number; f: number }[] = [];
    for (let u = S.from, i = 0; u < S.to; i++) {
      const f = o.full?.(u) ?? 0.4, one = !!o.full;
      // (told how thickly, it is one mass that thins out from the water and ends: a scrap by itself on the bare rock looks stuck on)
      if (one && f < 0.12) { u += 0.5; continue; }
      const w = 1 + (3 + 2.5 * f) * R() ** 1.8, mid = u + w / 2, L = Math.max(1.2, S.long(mid) * (one ? 0.3 + 0.7 * f : 1) * (0.16 + 0.84 * R() ** (1.5 - 0.6 * f))), gap = R() < 0.5 * (1 - f) + 0.04 && !one ? 0.4 + 2.4 * R() * (1.2 - f) : -(0.3 + 0.25 * f) * w;
      if (mid + w / 2 < S.to) all.push({ u: mid, w, L, f: i * 7.3 + k * 31 + seed });
      // (and the moss along the seep itself, that joins them)
      if (gap < 0 && (R() < 0.8 + 0.2 * f || one)) all.push({ u: mid + w / 2, w: 2.4 + (2 + 2 * f) * R(), L: (1.1 + 1.3 * R()) * (1 + f), f: i * 7.3 + 3.1 + k * 31 + seed });
      u += w + gap;
    }
    for (const T of all) {
      const detail = typeof o.detail === "number" ? o.detail : o.detail(T.u),
        ROW = [1.6, 0.62, 0.34, 0.21][detail],
        COL = [1.0, 0.42, 0.24, 0.1][detail],
        big = [2.1, 1.35, 1, 0.5][detail];
      const half = (v: number) => (T.w / 2) * (1 - 0.8 * v ** 1.6) * (0.82 + 0.36 * vnoise(v * T.L * 0.55, T.f, 21)) * smooth(-0.3, 0.5, (v * T.L) / T.w + 0.12),
        drift = (v: number) => 1.1 * smooth(0, 0.5, v) * (vnoise(v * T.L * 0.28 + 3, T.f, 22) - 0.5),
        fat = 0.2 + 0.1 * T.w,
        // how far it stands out: in cushions, one under the other, rounder above and drawn in beneath
        out = (a: number, v: number, u: number, y: number) => {
          const row = y * 0.62 + 0.9 * vnoise(u * 0.45, 7, 23) + 0.35 * vnoise(u * 1.3, y * 0.3, 27), q = row - Math.floor(row), lump = (1 - q) ** 0.45 * smooth(1, 0.86, q);
          return Math.max(0, 1 - a * a) ** 0.55 * (0.25 + 0.75 * smooth(-0.02, 0.14, v)) * (fat * (1 - 0.7 * v) + (0.2 + 0.4 * vnoise(u * 0.7, y * 0.5, 28)) * lump * (1 - 0.45 * v));
        },
        // on it: a from edge to edge (-1 to 1), v from the seep (0) to its end (1)
        at = (a: number, v: number, lift = 0) => {
          const u = T.u + drift(v) + a * half(v), top = 0.55 * (vnoise(u * 1.1, T.f, 29) - 0.35), y = S.y(u) + top * (1 - v) - v * T.L * (1 - 0.22 * a * a), q = W(u, y), h = out(a, v, u, y);
          return { p: along(q.p, q.n, h + lift), n: q.n, u, y, h };
        },
        side = (a: number, v: number): V3 => norm(sub(at(Math.min(1, a + 0.1), v).p, at(Math.max(-1, a - 0.1), v).p)),
        // the way its surface looks there: by how it swells, not by the wall behind it
        faces = (a: number, v: number, q: { u: number; y: number; h: number; n: V3 }, s: V3): V3 => { const e = 0.18, hx = (out(clamp(a + e / Math.max(0.3, half(v)), -1, 1), v, q.u + e, q.y) - q.h) / e, hy = (q.h - out(a, v, q.u, q.y - e)) / e; return norm(add(add(q.n, mul(s, clamp(-hx, -1.2, 1.2))), [0, clamp(-hy, -0.9, 1.3), 0])); };
      // what is behind the leaves: the moss they grow in, in the shade
      const N = [2, 3, 5, 7][detail], M = Math.max(2, Math.round(T.L / [3.2, 1.3, 0.6, 0.45][detail])),
        G = Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => { const a = -1 + (2 * i) / N, v = (j / M) * 0.97, q = at(a, v, i && i < N && j && j < M ? -0.1 : -(o.sunk ?? 0.1)), s = side(a, v); return { q, i: o.bare?.(q.u, q.y) ? -1 : m.v(q.p, tone(mix(GREENS[0], GREENS[1], 0.25 + 0.6 * vnoise(q.u * 1.7, q.y * 1.7, 24)), 0.95), faces(a, v, q, s), 0, 0.66) }; }));
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const c = [G[j][i].i, G[j][i + 1].i, G[j + 1][i + 1].i, G[j + 1][i].i]; if (Math.min(...c) >= 0) m.quad(c[0], c[1], c[2], c[3]); }
      // the ferns: row over row, each hanging over the one below, pale where the light gets at them
      const rows = Math.max(2, Math.round(T.L / ROW));
      for (let j = 0; j < rows; j++) {
        const v0 = (j + 0.2) / rows, n = Math.max(1, Math.round((2 * half(v0)) / COL) + (detail > 2 ? 4 : 0));
        for (let i = 0; i < n; i++) {
          const e = (q: number) => h1(T.f * 3.7 + j * 17.3 + i * 5.9 + q * 2.3), a0 = clamp(-1 + (2 * (i + 0.5 + 0.8 * (e(1) - 0.5))) / n, -0.97, 0.97), a = detail > 2 ? Math.sign(a0) * Math.abs(a0) ** 0.6 : a0, v = clamp(v0 + (0.9 * (e(2) - 0.5)) / rows, 0, 0.97), q = at(a, v);
          if (o.bare?.(q.u, q.y)) continue;
          const s = side(a, v), nn = faces(a, v, q, s), up = clamp(nn[1], 0, 1), l = (0.42 + 0.55 * e(3)) * big * (1 - 0.2 * v) * (detail > 2 ? 1.25 : 1), w = (0.115 + 0.075 * e(4)) * big * (detail > 2 ? 0.62 : 1),
            // they arch out of the cushion and over; on its top some stand up
            to = norm(add(add([0, -0.9 + 0.9 * up * e(11), 0], mul(nn, 0.45 + 0.4 * e(5))), mul(s, 0.4 * a + 0.9 * (e(6) - 0.5)))),
            foot = add(q.p, mul(to, -0.25 * l)), tip = add(foot, mul(to, l)),
            // young in patches and where a cushion swells, bluish where it drips, a dry one here and there
            young = clamp(0.5 * vnoise(q.u * 0.42 + 5, q.y * 0.3, 25 + k) + 0.34 * e(7) + 0.34 * up - 0.12), wet = smooth(0.6, 0.8, vnoise(q.u * 0.33, 9 + k, 26)),
            own = e(8) > 0.965 ? DRY : mix(mix(GREENS[young < 0.5 ? 1 : 2], GREENS[young < 0.5 ? 2 : 3], (young % 0.5) * 2), COOL, 0.45 * wet), shade = 0.6 + 0.25 * e(9), wind = 0.1 + 0.35 * v,
            nl = norm(add(add(nn, [0, 0.25, 0]), mul(s, 0.5 * (e(6) - 0.5))));
          const L_ = m.v(along(foot, s, -w), tone(own, shade), nl, wind * 0.4, 0.74), t_ = m.v(tip, tone(own, 0.96 + 0.18 * e(10)), nl, wind, 1), R_ = m.v(along(foot, s, w), tone(own, shade), nl, wind * 0.4, 0.74);
          m.stroke(L_, t_, R_, id++);
        }
      }
      // its end: tails that hang free, and drip
      const tails = [0, 1, 3, 6][detail] + (detail && T.L > 6 ? 2 : 0);
      for (let i = 0; i < tails; i++) {
        const e = (q: number) => h1(T.f * 5.1 + i * 3.7 + q * 1.9), v = 0.72 + 0.26 * e(1), a = 1.5 * (e(2) - 0.5), q = at(a, v), s = side(a, v), l = (0.9 + 2.4 * e(3) ** 1.5) * (0.6 + 0.06 * T.L), n = [1, 2, 4, 6][detail], w = 0.055 * big, c = mix(GREENS[1], GREENS[2], e(4));
        if (o.bare?.(q.u, q.y - l)) continue;
        const pt = (t: number): V3 => add(add(q.p, mul(q.n, 0.1 * Math.sin(t * 3) + 0.05)), add([0, -l * t, 0], mul(s, 0.16 * Math.sin(t * 4 + e(5) * 6) * t))), ids = Array.from({ length: n + 1 }, (_, j) => { const t = j / n, r = w * (1 - 0.8 * t) * (1 + 0.5 * (j % 2)); return [-1, 1].map((b) => m.v(along(pt(t), s, b * r), tone(c, 0.8 + 0.35 * t), norm(add(q.n, [0, 0.5, 0])), 0.4 + 0.5 * t, 0.9)); });
        for (let j = 0; j < n; j++) m.quad(ids[j][0], ids[j][1], ids[j + 1][1], ids[j + 1][0]);
      }
    }
  });
}

/** A piece of it, `wide` and `high` (m): the wall is at x 0, a little uneven, out is +x; it hangs from y = high down to 0. */
const hanggreen: Model = (seed, P) => {
  const detail = Number(P.detail ?? 1),
    habit = habitOf(seed),
    wide = Number(P.wide ?? [9, 14, 7, 12, 10, 16][habit]),
    high = Number(P.high ?? [9, 8, 11, 6, 13, 10][habit]),
    m = new Mesh("foliage", true),
    lean = (u: number) => 0.8 * (vnoise(u * 0.3, seed, 31) - 0.5),
    // one seep, or two, one a few metres under the other and to the side
    two = habit % 3 !== 2,
    long = (H: number, f: number) => (u: number) => H * (0.45 + 0.55 * smooth(1, 0.1, Math.abs(u - f * wide) / (0.62 * wide)));
  hangings(m, (u, y) => ({ p: [0.5 * (vnoise(u * 0.25, y * 0.25, seed + 30) - 0.5), y, u], n: [1, 0, 0] }), [
    { from: -wide / 2, to: (two ? 0.3 : 0.5) * wide, y: (u) => high - 0.4 + lean(u), long: long(high * 0.86, -0.12) },
    ...(two ? [{ from: -0.05 * wide, to: wide / 2, y: (u: number) => high * 0.62 + lean(u + 9), long: long(high * 0.52, 0.2) }] : []),
  ], { seed, detail });
  return m.done();
};
export const HANGING_BUDGET: Record<string, number[]> = { hanggreen: [320, 1500, 5000] };
export const HANGING: Record<string, Model> = { hanggreen };
