// The tall timber houses of a mountain hamlet, made to be painted: a storey of stone let into the slope, boards over it, and a steep red
// roof that is half the house. Built with the dwellings' kit (painted-homes.ts); the door looks to +x (or stands on that side of it), the
// foot is at the origin. Their stone goes 2 m into the ground, for a hillside. Nowhere two windows side by side over a door: that is a face.
import { UP, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, smooth, sub, tone, type V3 } from "./mesh";
import { ramp } from "./painted";
import { breaks, built, quad, sheet, stick, timber, woodpile, yard, type Hole, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, habitOf, mottle } from "./painted-kit";
import type { MeshData, Model, Params } from "./types";

export const ROOFS = [colours("#46302b", "#5c3f38", "#74554c"), colours("#402c29", "#543a35", "#6a4c45"), colours("#4a332b", "#63463b", "#7a5b4d")],
  WALLS = [colours("#b09c77", "#c6b48d", "#d3c39f"), colours("#8d7150", "#a68661", "#ba9a73"), colours("#a59880", "#b9ad95", "#c9bea6")],
  /** How far down its stone goes (m). */
  DEEP = -2,
  TRIM = [hex("#5a3f2e"), hex("#4d382b"), hex("#6b4c36")],
  STONE = colours("#5f5c58", "#7b766f", "#968f84"),
  DOORS = ["#48606a", "#6a3b2c", "#4f5f45", "#5b4a3a", "#3f5560", "#70502f"];

/** One line of a roof's side: how far out from the ridge, how high. */
type Line = [number, number][];
interface House {
  /** Along the ridge, across it; how high its stone, its walls (to the eaves) and its ridge are. */
  L: number;
  W: number;
  S: number;
  H: number;
  T: number;
  /** The ridge looks at one (the gable to the front), or lies across. */
  gable: boolean;
  /** Boards that lie, or stand. */
  lie?: boolean;
  wall: number;
  roof: number;
  /** How far the roof runs out over the front gable (0.6). */
  fore?: number;
}
const HOUSES: House[] = [
  { L: 6.2, W: 4.5, S: 2.15, H: 4.7, T: 8.7, gable: true, wall: 0, roof: 0 },
  { L: 6.6, W: 4.6, S: 1.0, H: 3.6, T: 7.5, gable: false, wall: 1, roof: 1, lie: true },
  { L: 6.4, W: 5.2, S: 2.3, H: 4.9, T: 8.9, gable: true, wall: 2, roof: 2, lie: true, fore: 1.75 },
  { L: 3.7, W: 3.2, S: 1.45, H: 3.5, T: 6.3, gable: true, wall: 2, roof: 0, lie: true, fore: 1.0 },
  { L: 6.0, W: 4.2, S: 1.2, H: 4.3, T: 8.2, gable: true, wall: 1, roof: 1 },
  { L: 5.6, W: 4.4, S: 1.9, H: 5.3, T: 9.4, gable: true, wall: 0, roof: 2 },
];

/** What a carpenter needs to know: where along the ridge, how high and how far across is in the model (`U`), and which way (`dir`); the colours. */
export interface Trade {
  U: (l: number, y: number, w: number) => V3;
  dir: (l: number, y: number, w: number) => V3;
  skin: V3[];
  red: V3[];
  trim: V3;
  door: V3;
  snow: number;
  /** Boards that lie. */
  lie?: boolean;
  stone: (i: number, p: V3) => V3;
}
/** The carpenter's and the mason's work: walls of stone or boards with their openings, roofs of shingles, chimneys, stairs, snow. */
export function carpenter(Y: Yard, K: Trade) {
  const D = Y.detail,
    { U, dir, skin, red, trim, door, snow, stone } = K;
  /** A place on the wall from a to b that looks to n: s along it, y up, o out of it. */
  const on = (a: V3, b: V3, n: V3) => {
    const d = norm(sub(b, a));
    return (s: number, y: number, o = 0): V3 => along([a[0] + d[0] * s, y, a[2] + d[2] * s], n, o);
  };
  /** The stones of a foot wall, each its own face, in rough courses. */
  const masonry = (a: V3, b: V3, n: V3, y0: number, y1: number, holes: Hole[]) => {
    const q = on(a, b, n),
      len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      cut = holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2]),
      rows = breaks(y0, y1, [1.1, 0.5, 0.27][D], holes.flatMap((h) => [h.y, h.y + h.h]));
    // (and on down into the ground, for a slope: larger ones)
    if (y1 <= y0) rows.length = 1;
    rows.unshift(...[[DEEP], [DEEP, DEEP / 2], [DEEP, 0.72 * DEEP, 0.46 * DEEP, 0.22 * DEEP]][D].filter((y) => y < y0));
    for (let j = 0; j + 1 < rows.length; j++) {
      const [ya, yb] = [rows[j], rows[j + 1]],
        off = h1(j * 3.3 + a[0]) * 0.3,
        ss = [0];
      while (ss[ss.length - 1] < len) ss.push(ss[ss.length - 1] + [2.6, 0.75, 0.42][D] * (yb < 0.01 ? 1.6 : 1) * (0.65 + 0.7 * h1(ss.length * 3.1 + j * 7.7 + a[2] + off)));
      ss.pop();
      if (len - ss[ss.length - 1] < 0.15) ss.pop();
      const at = breaks(0, len, 99, [...ss, ...cut]);
      for (let i = 0; i + 1 < at.length; i++) {
        const [s0, s1] = [at[i], at[i + 1]];
        if (s1 - s0 < 0.02 || holes.some((h) => Math.abs((s0 + s1) / 2 - h.s) < h.w / 2 && (ya + yb) / 2 > h.y && (ya + yb) / 2 < h.y + h.h)) continue;
        const e = (x: number) => h1(i * 3.7 + j * 9.1 + x * 5.3 + a[0] * 3 + a[2]) - 0.5,
          c = stone(i * 7 + j * 13 + a[0] + a[2], q(s0, (ya + yb) / 2));
        if (D < 2) { quad(Y.m, [q(s0, ya), q(s1, ya), q(s1, yb), q(s0, yb)], norm(add(n, [0.25 * e(1), 0.3 * e(2), 0.25 * e(3)])), c, 0.9); continue; }
        // the bed they lie in, dark, and the stone standing out of it, its corners off
        quad(Y.m, [q(s0, ya), q(s1, ya), q(s1, yb), q(s0, yb)], n, tone(c, 0.5), 0.5);
        const g = 0.022, x = Math.min(0.09, (s1 - s0) * 0.25), z = (yb - ya) * 0.28;
        quad(Y.m, [q(s0 + g + x * (0.5 + e(4)), ya + g, 0.045), q(s1 - g - x * (0.5 + e(5)), ya + g, 0.04), q(s1 - g, ya + z, 0.055), q(s1 - g, yb - z, 0.05), q(s1 - g - x * (0.5 + e(6)), yb - g, 0.035), q(s0 + g + x * (0.5 + e(7)), yb - g, 0.04), q(s0 + g, yb - z, 0.05), q(s0 + g, ya + z, 0.05)], norm(add(n, [0.35 * e(1), 0.4 * e(2) + 0.08, 0.35 * e(3)])), c, 0.95);
      }
    }
  };
  /** Boards on a wall, standing or lying: `peak` where along it its top is (none: it is level), `h0`, `h1` how high its two ends are. */
  const clad = (a: V3, b: V3, n: V3, y0: number, y1: number, holes: Hole[], peak?: [number, number], lie = K.lie) => {
    const q = on(a, b, n),
      len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      [pk, py] = peak ?? [len / 2, y1],
      top = (s: number) => (peak ? (s < pk ? lerp(y1, py, s / pk) : lerp(py, y1, (s - pk) / (len - pk))) : y1),
      ends = (y: number): [number, number] => { const t = y > y1 ? (y - y1) / (py - y1) : 0; return [pk * t, len - (len - pk) * t]; },
      own = (i: number) => tone(ramp(skin, 0.1 + 0.8 * h1(i * 3.7 + a[0] * 2 + a[2] + Y.ph)), 0.95 + 0.1 * h1(i * 7.1)),
      wet = (c: V3, p: V3) => tone(c, (0.8 + 0.2 * smooth(y0, y0 + 0.9, p[1])) * mottle(p, 1.1, Y.ph));
    if (lie) {
      const rows = breaks(y0, py - 0.02, [1.6, 0.5, 0.235][D], [y1, ...holes.flatMap((h) => [h.y, h.y + h.h])]);
      for (let j = 0; j + 1 < rows.length; j++) {
        const [ya, yb] = [rows[j], rows[j + 1]],
          [A, B] = [ends(ya), ends(yb)],
          cut = holes.filter((h) => (ya + yb) / 2 > h.y && (ya + yb) / 2 < h.y + h.h).map((h) => [h.s - h.w / 2, h.s + h.w / 2]).sort((x, z) => x[0] - z[0]),
          runs: [number, number, number, number][] = [];
        let [s, t] = [A[0], B[0]];
        for (const [g0, g1] of cut) runs.push([s, g0, g0, t]), ([s, t] = [g1, g1]);
        runs.push([s, A[1], B[1], t]);
        for (const [r0, r1, r2, r3] of runs) {
          if (r1 - r0 < 0.02) continue;
          // (one long board, or two that meet)
          const joint = D === 2 && r1 - r0 > 2.6 ? [0, 0.3 + 0.4 * h1(j * 5.3 + a[0]), 1] : [0, 1];
          for (let i = 0; i + 1 < joint.length; i++) {
            const [u, v] = [joint[i], joint[i + 1]],
              c = own(j * 3 + i),
              ps = [q(lerp(r0, r1, u), ya, 0.035), q(lerp(r0, r1, v), ya, 0.035), q(lerp(r3, r2, v), yb), q(lerp(r3, r2, u), yb)];
            quad(Y.m, ps, along(n, UP, 0.12), ps.map((p, x) => tone(wet(c, p), x < 2 ? 1.05 : 0.9)));
            if (D === 2) quad(Y.m, [ps[0], ps[1], q(lerp(r0, r1, v), ya, -0.005), q(lerp(r0, r1, u), ya, -0.005)], [0, -1, 0], tone(c, 0.42), 0.4);
          }
        }
      }
      return;
    }
    const at = breaks(0, len, [1.5, 0.55, 0.26][D], [...(peak ? [pk] : []), ...holes.flatMap((h) => [h.s - h.w / 2, h.s + h.w / 2])]);
    for (let i = 0; i + 1 < at.length; i++) {
      const [s0, s1] = [at[i], at[i + 1]],
        mid = (s0 + s1) / 2,
        c = own(i),
        cut = holes.filter((h) => Math.abs(mid - h.s) < h.w / 2).sort((x, z) => x.y - z.y),
        runs: [number, number | null][] = [];
      let y = y0;
      for (const h of cut) runs.push([y, h.y]), (y = h.y + h.h);
      runs.push([y, null]);
      for (const [ya, yb] of runs) {
        const ps = [q(s0, ya), q(s1, ya), q(s1, yb ?? top(s1)), q(s0, yb ?? top(s0))];
        quad(Y.m, ps, n, ps.map((p) => wet(c, p)));
        // the lath over the joint, and the shadow it throws
        if (D === 2 && i) { const w = 0.03, yt = yb ?? top(s0); quad(Y.m, [q(s0 - w, ya, 0.035), q(s0 + w, ya, 0.035), q(s0 + w, yt, 0.035), q(s0 - w, yt, 0.035)], n, tone(c, 1.06)); for (const e of [-1, 1]) quad(Y.m, [q(s0 + e * w, ya, 0.035), q(s0 + e * w, yt, 0.035), q(s0 + e * w, yt), q(s0 + e * w, ya)], mul(norm(sub(b, a)), e), tone(c, 0.62), 0.6); }
      }
    }
  };
  /** What fills an opening: a door of planks, or panes in a frame with its shutters. */
  const fill = (a: V3, b: V3, n: V3, h: Hole, o: { shutters?: number; box?: boolean; deep?: number } = {}) => {
    const q = on(a, b, n),
      d = norm(sub(b, a)),
      deep = D ? (o.deep ?? 0.1) : 0.01,
      [s0, s1, ya, yb] = [h.s - h.w / 2, h.s + h.w / 2, h.y, h.y + h.h],
      back = [q(s0, ya, -deep), q(s1, ya, -deep), q(s1, yb, -deep), q(s0, yb, -deep)];
    if (D) {
      const rim = [q(s0, ya), q(s1, ya), q(s1, yb), q(s0, yb)];
      [UP, mul(d, -1), [0, -1, 0] as V3, d].forEach((o2, i) => quad(Y.m, [rim[i], rim[(i + 1) % 4], back[(i + 1) % 4], back[i]], o2, tone(trim, i ? 0.75 : 1.2), 0.5));
    }
    if (h.door) {
      const N = [1, 2, 5][D];
      for (let i = 0; i < N; i++) quad(Y.m, [q(lerp(s0, s1, i / N), ya, -deep), q(lerp(s0, s1, (i + 1) / N) - (N > 2 ? 0.012 : 0), ya, -deep), q(lerp(s0, s1, (i + 1) / N) - (N > 2 ? 0.012 : 0), yb, -deep), q(lerp(s0, s1, i / N), yb, -deep)], n, [0, 1, 2, 3].map((x) => tone(h.door!, (0.85 + 0.28 * h1(i * 3.1 + Y.ph)) * (x < 2 ? 0.82 : 1))), 0.65);
      if (D) for (const t of [0.18, 0.76]) timber(Y, q(s0 + 0.03, lerp(ya, yb, t), 0.02 - deep), q(s1 - 0.03, lerp(ya, yb, t), 0.02 - deep), 0.035, 0.1, tone(h.door, 0.68));
    } else {
      if (h1(h.s * 3.3 + h.y * 7.1 + Y.ph) < Y.lit) { const g = back.map((x, i) => Y.glow.v(x, hex(i < 2 ? "#a8622a" : "#cf8a42"), n, 0, 1)); Y.glow.quad(g[0], g[1], g[2], g[3]); }
      else quad(Y.m, back, n, colours("#1f2326", "#1f2326", "#465058", "#465058"), 0.6);
      if (D) {
        const bar = hex("#b9ae97");
        timber(Y, q(h.s, ya, 0.02 - deep), q(h.s, yb, 0.02 - deep), 0.045, 0.04, bar, n);
        for (const t of D === 2 && h.h > 0.8 ? [0.36, 0.68] : [0.5]) timber(Y, q(s0, lerp(ya, yb, t), 0.02 - deep), q(s1, lerp(ya, yb, t), 0.02 - deep), 0.03, 0.035, bar);
      }
    }
    if (!D) return;
    for (const s of [s0 - 0.05, s1 + 0.05]) timber(Y, q(s, ya - 0.06, 0.035), q(s, yb + 0.06, 0.035), 0.11, 0.07, trim, n);
    timber(Y, q(s0 - 0.16, yb + 0.07, 0.05), q(s1 + 0.16, yb + 0.07, 0.05), 0.12, 0.13, tone(trim, 1.1));
    if (h.door) return;
    timber(Y, q(s0 - 0.14, ya - 0.06, 0.06), q(s1 + 0.14, ya - 0.06, 0.06), 0.16, 0.07, tone(trim, 1.15));
    // shutters, open against the wall; `shutters` 1 or -1 is one at that side, 2 both
    for (const e of o.shutters ? (Math.abs(o.shutters) === 2 ? [-1, 1] : [Math.sign(o.shutters)]) : []) {
      const w = h.w * (Math.abs(o.shutters!) === 2 ? 0.52 : 0.9),
        x0 = e < 0 ? s0 - 0.11 - w : s1 + 0.11,
        c = tone(door, 1.05);
      quad(Y.m, [q(x0, ya, 0.06), q(x0 + w, ya, 0.06), q(x0 + w, yb, 0.06), q(x0, yb, 0.06)], n, [tone(c, 0.85), tone(c, 0.85), c, c]);
      for (const [x, i] of [[x0, -1], [x0 + w, 1]]) quad(Y.m, [q(x, ya, 0.06), q(x, yb, 0.06), q(x, yb), q(x, ya)], mul(d, i), tone(c, 0.6), 0.6);
      if (D === 2) for (const t of [0.17, 0.83]) timber(Y, q(x0 + 0.03, lerp(ya, yb, t), 0.07), q(x0 + w - 0.03, lerp(ya, yb, t), 0.07), 0.03, 0.09, tone(c, 0.72));
    }
    if (o.box) {
      timber(Y, q(s0 - 0.05, ya - 0.2, 0.17), q(s1 + 0.05, ya - 0.2, 0.17), 0.22, 0.2, tone(trim, 1.2));
      if (snow) cap(q(h.s, ya - 0.11, 0.17), h.w / 2 + 0.05, 0.12, 0.12, d, n);
      else for (let i = 0, N = D === 2 ? 34 : 9; i < N; i++) {
        const p = q(lerp(s0 - 0.03, s1 + 0.03, h1(i * 3.1)), ya - 0.11, 0.1 + 0.16 * h1(i * 5.7)),
          t = along(along(p, UP, 0.1 + 0.16 * h1(i * 7.3)), n, 0.14 * h1(i * 9.1) - 0.03),
          leaf = i % 3 > 0;
        dab(Y.leaf, p, t, d, D === 2 ? 0.055 : 0.11, norm(along(n, UP, 0.8)), hex("#445a30"), leaf ? hex("#6f8544") : hex(["#b9546a", "#c98a94", "#c7b9ae"][i % 5 % 3]), 0, 0.3);
      }
    }
  };
  /** The roof's side `s` along `line`, from l0 to l1: shingles in rows, each lying over the next, from the ridge down. */
  const shingled = (at: (u: number, t: number) => V3, up: V3, len: number, wide: number, id: number, c0 = red) => {
    const rows = Math.max(2, Math.round(len / [2.6, 0.75, 0.33][D])),
      cols = Math.max(1, Math.round(wide / [3.4, 0.95, 0.31][D]));
    /** The roof's colour at a place on it: paler at the ridge, darker and mossy toward the eaves, changing slowly along it. */
    const hue = (u: number, t: number): V3 => {
      const p = at(clamp(u), clamp(t)),
        slow = Math.sin(p[0] * 0.9 + p[2] * 0.7 + id) * Math.sin(p[1] * 0.8 + p[2] * 0.5 + id * 1.7 + Y.ph),
        c = ramp(c0, clamp(lerp(0.78, 0.26, t ** 0.8) + 0.14 * slow));
      return mix(c, hex("#565a37"), 0.5 * smooth(0.45, 1.05, t + 0.16 * slow + 0.08 * Math.sin(p[0] * 2.3 + p[2] * 2.9 + id)));
    };
    for (let j = 0; j < rows; j++) {
      const [t0, t1] = [j / rows, Math.min(1, (j + 1) / rows + (j + 1 < rows ? 0.1 / len : 0))],
        off = j % 2 ? 0.5 : 0,
        raw = norm(cross(sub(at(1, t0), at(0, t0)), sub(at(0.5, t1), at(0.5, t0)))),
        n = mul(raw, dot(raw, up) < 0 ? -1 : 1);
      for (let i = 0; i < cols + (off ? 1 : 0); i++) {
        const e = h1(i * 3.3 + j * 7.7 + id + Y.ph),
          jog = (x: number) => (x <= 0 || x >= cols ? 0 : 0.22 * (h1(x * 5.1 + j * 3.7 + id) - 0.5)),
          [x0, x1] = [Math.max(0, i - off), Math.min(cols, i + 1 - off)],
          [u0, u1] = [(x0 + jog(x0)) / cols, (x1 + jog(x1)) / cols],
          // one tile is hardly other than the next
          own = lerp(1 - [0.015, 0.04, 0.085][D], 1 + [0.015, 0.04, 0.085][D], e),
          drop = j + 1 < rows ? (0.05 / len) * (h1(i * 5 + j + id) - 0.5) : 0,
          t = [0.05, 0.05, 0.04][D] * (0.8 + 0.6 * e),
          q = (u: number, v: number, o: number) => along(at(clamp(u), v), n, o);
        quad(Y.m, [q(u0, t0, 0), q(u1, t0, 0), q(u1, t1 + drop, t), q(u0, t1 + drop, t)], n, [tone(hue(u0, t0), own * 0.97), tone(hue(u1, t0), own * 0.97), tone(hue(u1, t1), own * 1.03), tone(hue(u0, t1), own * 1.03)]);
        if (D) quad(Y.m, [q(u0, t1 + drop, t), q(u1, t1 + drop, t), q(u1, t1 + drop, -0.02), q(u0, t1 + drop, -0.02)], norm(sub(at(0.5, 1), at(0.5, 0.9))), tone(hue((u0 + u1) / 2, t1), 0.42), 0.5);
      }
    }
  };
  const walk = (line: Line) => {
    const len = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])),
      all = len.reduce((x, y) => x + y, 0);
    return { all, at: (t: number): [number, number] => { let x = clamp(t) * all; for (let i = 0; i < len.length; i++) { if (x <= len[i] + 1e-6 || i === len.length - 1) return [lerp(line[i][0], line[i + 1][0], x / len[i]), lerp(line[i][1], line[i + 1][1], x / len[i])]; x -= len[i]; } return line[0]; } };
  };
  /** Snow lying on a roof's side from `ta(u)` down to `tb(u)`: thick, soft at its edges, its rim never straight. */
  const lying = (at: (u: number, t: number) => V3, up: V3, wide: number, ta: (u: number) => number, tb: (u: number) => number, thick: number, id: number) => {
    const e = 0.5 / Math.max(1, wide),
      us = D ? [0, e * 0.35, ...breaks(e, 1 - e, [0, 0.09, 0.034][D]), 1 - e * 0.35, 1] : [0, 0.5, 1],
      vs = [[0, 0.5, 1], [0, 0.3, 0.8, 1], [0, 0.1, 0.32, 0.6, 0.82, 0.95, 1]][D],
      n = (u: number, t: number) => { const c = norm(cross(sub(at(clamp(u + 0.02), t), at(clamp(u - 0.02), t)), sub(at(u, clamp(t + 0.02)), at(u, clamp(t - 0.02))))); return mul(c, dot(c, up) < 0 ? -1 : 1); },
      soft = (x: number) => Math.sqrt(Math.max(0, 1 - Math.abs(2 * x - 1) ** 3.2)),
      p = (u: number, v: number): V3 => {
        const t = lerp(ta(u), tb(u), v),
          rim = Math.min(1, soft(v) * Math.min(1, Math.sqrt(clamp(Math.min(u, 1 - u) / e)) + 0.02)),
          // (over the edge it hangs a little)
          h = thick * rim * (0.75 + 0.35 * Math.sin(u * wide * 1.3 + id) * Math.sin(v * 3 + id * 2) + 0.12 * Math.sin(u * wide * 3.1 + id));
        return along(along(at(clamp(u), clamp(t)), n(u, clamp(t)), h + 0.015), sub(at(u, 1), at(u, 0.98)), t > 1 ? (t - 1) * 40 : 0);
      };
    sheet(Y.m, us, vs, (u, v) => p(u, clamp(v)), () => UP, (q, u, v) => tone(mix(hex("#e6ebef"), hex("#b7cad9"), 0.65 * (1 - Math.min(soft(v), 1))), 0.97 + 0.04 * Math.sin(q[0] * 2.3 + q[2] * 3.1 + u)));
  };
  /** Ice hanging from the eaves, in twos and threes. */
  const icicles = (a: V3, b: V3, id: number) => {
    if (D < 2) return;
    const len = Math.hypot(...sub(b, a));
    for (let i = 0; i < len * 3.2; i++) {
      const u = h1(i * 3.7 + id + Y.ph);
      if (Math.sin(u * len * 1.9 + id) < 0.1) continue;
      const q = mix(a, b, 0.02 + 0.96 * u),
        l = 0.12 + 0.42 * h1(i * 7.1 + id) ** 2;
      stick(Y, q, add(q, [0, -l, 0]), 0.028, 0.004, hex("#a9c6d8"), { sides: 3 });
    }
  };
  /** A roof about the ridge at height T from l0 to l1, its two sides down the lines `A` (at +w) and `B` (at -w). */
  const roofed = (l0: number, l1: number, A: Line, B: Line, V = U, vdir = dir, sag = 0.07, id = 0) => {
    ([[1, A], [-1, B]] as [number, Line][]).forEach(([s, line]) => {
      const w = walk(line),
        low = (l: number, t: number) => sag * Math.sin(clamp((l - l0) / (l1 - l0)) * Math.PI) * (1 - 0.6 * t),
        at = (u: number, t: number): V3 => { const l = lerp(l0, l1, u), [x, y] = w.at(t); return V(l, y - low(l, t), s * x); };
      shingled(at, UP, w.all, l1 - l0, id + s * 11);
      if (snow) {
        // it slides off where the roof is steep, and stays where it flattens out over the wall, and along the ridge
        const bend = 1 - Math.hypot(line[line.length - 1][0] - line[line.length - 2][0], line[line.length - 1][1] - line[line.length - 2][1]) / w.all,
          wide = l1 - l0,
          wave = (u: number, k: number) => 0.5 + 0.3 * Math.sin(u * wide * 0.9 + k + id + Y.ph) + 0.2 * Math.sin(u * wide * 2.3 + k * 2 + id);
        lying(at, UP, wide, (u) => bend - ((0.12 + 0.95 * wave(u, s) ** 1.6) * snow) / w.all, () => 1 + 0.05 / w.all, 0.24 * (0.5 + 0.5 * snow), id + s * 3);
        if (D) lying(at, UP, wide, () => 0, (u) => ((0.3 + 1.5 * wave(u, s * 2 + 1) ** 2) * snow) / w.all, 0.13, id + s * 5);
        icicles(V(l0 + 0.1, line[line.length - 1][1] - 0.02, s * line[line.length - 1][0]), V(l1 - 0.1, line[line.length - 1][1] - 0.02, s * line[line.length - 1][0]), id + s);
      }
      // its under side, the boards along its two ends, the edge at the eaves with what carries it
      for (let i = 0; i + 1 < line.length; i++) {
        const [[x0, y0], [x1, y1]] = [line[i], line[i + 1]],
          out = vdir(0, -(x1 - x0), -s * (y0 - y1));
        quad(Y.m, [V(l0, y0 - 0.07, s * x0), V(l1, y0 - 0.07, s * x0), V(l1, y1 - 0.07, s * x1), V(l0, y1 - 0.07, s * x1)], out, tone(trim, 0.62), 0.35);
        for (const [l, e] of [[l0, -1], [l1, 1]]) {
          const o = vdir(e, 0, 0),
            ps = [V(l, y0 + 0.05, s * x0), V(l, y1 + 0.05, s * x1), V(l, y1 - 0.2, s * x1), V(l, y0 - 0.2 - (i ? 0 : 0.06), s * x0)].map((p) => along(p, o, 0.02));
          quad(Y.m, ps, o, D ? [tone(trim, 1.25), tone(trim, 1.15), trim, trim] : tone(trim, 1.1));
          if (D === 2) quad(Y.m, [ps[3], ps[2], along(ps[2], o, -0.06), along(ps[3], o, -0.06)], [0, -1, 0], tone(trim, 0.6), 0.5);
        }
      }
      const [xe, ye] = line[line.length - 1],
        [xb, yb] = line[line.length - 2],
        f = 0.55 / Math.max(0.55, Math.hypot(xe - xb, ye - yb)),
        [xi, yi] = [lerp(xe, xb, f), lerp(ye, yb, f)];
      if (D === 2) for (let l = l0 + 0.45; l < l1 - 0.2; l += 0.68) timber(Y, V(l, yi - 0.13, s * xi), V(l, ye - 0.13, s * (xe - 0.04)), 0.1, 0.12, tone(trim, 1.1));
    });
  };
  /** A cushion of snow on something flat: `x` and `z` half its size. */
  const cap = (c: V3, x: number, z: number, h: number, X = dir(0, 0, 1), Z = dir(1, 0, 0)) => {
    const vs = D === 2 ? [0, 0.12, 0.35, 0.65, 0.88, 1] : [0, 0.25, 0.75, 1],
      r = (v: number) => Math.sqrt(Math.max(0, 1 - Math.abs(2 * v - 1) ** 3));
    sheet(Y.m, vs, vs, (u, v) => along(along(along(c, X, (2 * clamp(u) - 1) * x), Z, (2 * clamp(v) - 1) * z), UP, h * r(clamp(u)) * r(clamp(v)) * (0.9 + 0.2 * Math.sin(u * 5 + v * 3 + c[0]))), () => UP, (_p, u, v) => mix(hex("#b7cad9"), hex("#e6ebef"), r(u) * r(v)));
  };
  const ridgeCap = (l0: number, l1: number, y: number) => {
    if (!D) return;
    for (const s of [-1, 1]) for (let i = 0, N = D === 2 ? 6 : 2; i < N; i++) {
      const p = (l: number, o: number, dn: number): V3 => U(l, y - 0.07 * Math.sin(clamp((l - l0) / (l1 - l0)) * Math.PI) + 0.09 - dn, s * o),
        [a, b] = [lerp(l0 - 0.04, l1 + 0.04, i / N), lerp(l0 - 0.04, l1 + 0.04, (i + 1) / N) + 0.03];
      quad(Y.m, [p(a, 0, 0), p(b, 0, 0), p(b, 0.15, 0.2), p(a, 0.15, 0.2)], dir(0, 0.5, s), tone(ramp(red, 0.2 + 0.5 * h1(i * 3 + s)), 0.9));
    }
  };
  const chimney = (l: number, w: number, y0: number, y1: number, r = 0.36) => {
    const rows = [1, 4, 8][D],
      o = [dir(1, 0, 0), dir(0, 0, 1), dir(-1, 0, 0), dir(0, 0, -1)];
    for (let j = 0; j < rows; j++) {
      const [ya, yb] = [lerp(y0, y1, j / rows), lerp(y0, y1, (j + 1) / rows)];
      o.forEach((n, i) => {
        const d = o[(i + 1) % 4],
          c = add(U(l, 0, w), mul(n, r)),
          split = D === 2 ? 0.5 * (h1(j * 3 + i) - 0.5) * r : 0;
        for (const [a, b] of D === 2 ? [[-r, split], [split, r]] : [[-r, r]]) { const e = h1(j * 7 + i * 3 + a * 5); quad(Y.m, [[a, ya], [b, ya], [b, yb], [a, yb]].map(([x, y]): V3 => along([c[0], y, c[2]], d, x)), norm(add(n, [0.3 * (e - 0.5), 0.2 * (h1(e * 91) - 0.4), 0.3 * (h1(e * 37) - 0.5)])), tone(ramp(STONE, 0.15 + 0.75 * e), 0.88 + 0.2 * (ya > y1 - 0.3 ? 0 : 0.5)), 0.95); }
      });
    }
    const [q, h] = [r + 0.08, 0.12],
      P = (a: number, b: number, y: number) => add(add(U(l, 0, w), mul(o[0], a * q)), add(mul(o[1], b * q), [0, y, 0]));
    o.forEach((n, i) => { const e = [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]][i]; quad(Y.m, [P(e[0], e[1], y1), P(e[2], e[3], y1), P(e[2], e[3], y1 + h), P(e[0], e[1], y1 + h)], n, tone(STONE[2], 0.95)); });
    quad(Y.m, [P(1, 1, y1 + h), P(-1, 1, y1 + h), P(-1, -1, y1 + h), P(1, -1, y1 + h)], UP, hex("#3a3532"));
    // (two stones and a slab over them, against the rain)
    if (D) { for (const s of [-1, 1]) timber(Y, add(P(0, 0, y1 + h), mul(o[1], s * r * 0.7)), add(P(0, 0, y1 + h + 0.22), mul(o[1], s * r * 0.7)), 0.4, 0.16, STONE[1], o[0]); timber(Y, along(P(0, 0, y1 + h + 0.26), o[1], -r * 1.05), along(P(0, 0, y1 + h + 0.26), o[1], r * 1.05), 0.7, 0.08, STONE[2]); }
    if (snow && D) cap(P(0, 0, y1 + h + 0.3), r * 1.05, 0.38, 0.13);
    return add(U(l, 0, w), [0, y1 + h + 0.1, 0]);
  };
  /** Firewood against a wall, on a footing of its own: as `woodpile`. */
  const wood = (a: V3, d: V3, n: V3, L: number, H: number) => {
    woodpile(Y, a, d, n, L, H, hex("#6a5340"));
    const [b, A, B] = [along(a, d, L), along(a, n, -0.5), along(along(a, d, L), n, -0.5)];
    masonry(a, b, n, 0, 0, []), masonry(A, a, mul(d, -1), 0, 0, []), masonry(b, B, d, 0, 0, []);
    if (snow && D) cap(along(add(mix(a, b, 0.5), [0, H, 0]), n, -0.2), L / 2, 0.24, 0.16, d, n);
  };
  /** Stairs from the ground at `a` up to `b` (their front edges), `w` wide. */
  const stairs = (a: V3, b: V3, side: V3, w: number, solid: boolean) => {
    const rise = b[1] - a[1],
      N = Math.max(1, Math.round(rise / [0.6, 0.38, 0.2][D])),
      f = norm([b[0] - a[0], 0, b[2] - a[2]]),
      run = Math.hypot(b[0] - a[0], b[2] - a[2]) / N;
    for (let i = 0; i < N; i++) {
      const p = add(mix(a, b, i / N), [0, rise / N, 0]),
        c = solid ? tone(ramp(STONE, 0.4 + 0.5 * h1(i * 3.7)), 1) : tone(trim, 1.2 + 0.25 * h1(i * 3.1)),
        q = (s: number, r: number, y: number): V3 => along(along(along(p, side, (s * w) / 2), f, r), UP, y);
      quad(Y.m, [q(-1, -0.03, 0), q(1, -0.03, 0), q(1, run, 0), q(-1, run, 0)], UP, tone(c, 1.1));
      const h = solid ? i ? -rise / N : DEEP - rise / N : -0.07;
      quad(Y.m, [q(-1, -0.03, 0), q(1, -0.03, 0), q(1, -0.03, h), q(-1, -0.03, h)], mul(f, -1), tone(c, 0.72), 0.7);
      if (solid) for (const s of [-1, 1]) quad(Y.m, [q(s, -0.03, 0), q(s, run, 0), [q(s, run, 0)[0], DEEP, q(s, run, 0)[2]], [q(s, 0, 0)[0], DEEP, q(s, 0, 0)[2]]], mul(side, s), tone(c, 0.85));
    }
    if (!solid) chunk(Y.m, [a[0], DEEP / 2 + 0.02, a[2]], [0.62, -DEEP * 0.6, 0.62], 41, STONE[1], D < 2);
    if (!solid) for (const s of [-1, 1]) timber(Y, along(add(a, [0, 0.14, 0]), side, (s * w) / 2), along(add(b, [0, 0.02, 0]), side, (s * w) / 2), 0.06, 0.26, trim, norm(cross(side, sub(b, a))));
  };
  return { on, masonry, clad, fill, shingled, walk, lying, icicles, roofed, cap, ridgeCap, chimney, wood, stairs };
}

function raise(seed: number, P: Params): { out: MeshData[]; flue?: V3 } {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    more = Math.floor(Math.abs(seed) / 6),
    D = Y.detail,
    F = HOUSES[habit],
    k = more % 2 ? -1 : 1,
    skin = WALLS[(F.wall + more) % 3],
    red = ROOFS[(F.roof + more) % 3],
    trim = TRIM[(habit + more) % 3],
    door = hex(DOORS[(habit + 2 * more) % 6]),
    snow = clamp(Number(P.snow ?? 0)),
    { L, W, S, H, T } = F,
    U = (l: number, y: number, w: number): V3 => (F.gable ? [l, y, k * w] : [w, y, k * l]),
    dir = (l: number, y: number, w: number) => norm(U(l, y, w)),
    stone = (i: number, p: V3) => tone(mix(ramp(STONE, 0.1 + 0.8 * h1(i * 3.7 + Y.ph)), hex("#56603a"), 0.35 * (1 - smooth(0, 0.8, p[1])) * h1(i * 5.1)), 0.7 + 0.3 * smooth(-0.1, 0.7, p[1]));
  const { on, masonry, clad, fill, shingled, walk, lying, icicles, roofed, cap, ridgeCap, chimney, wood, stairs } = carpenter(Y, { U, dir, skin, red, trim, door, snow, lie: F.lie, stone });

  // the corners of the house, gone round from its front gable
  const c4 = (h: number, lx = L / 2, wx = W / 2): [V3, V3, V3][] => [[U(lx, h, -wx), U(lx, h, wx), dir(1, 0, 0)], [U(lx, h, wx), U(-lx, h, wx), dir(0, 0, 1)], [U(-lx, h, wx), U(-lx, h, -wx), dir(-1, 0, 0)], [U(-lx, h, -wx), U(lx, h, -wx), dir(0, 0, -1)]],
    steep = (T - H) / (W / 2),
    over = 0.72,
    /** A side of the roof that flattens over the wall: to where the eaves are. */
    side = (o = over, kick = 0.55): Line => { const w1 = W / 2 - 0.12; return [[0, T + 0.12], [w1, T + 0.12 - steep * w1], [W / 2 + o, T + 0.12 - steep * w1 - steep * kick * (o + 0.12)]]; },
    walls = c4(0),
    /** The openings of each of the four sides, and what is in them. */
    holes: { h: Hole; o?: { shutters?: number; box?: boolean; deep?: number } }[][] = [[], [], [], []],
    win = (s: number, y: number, w = 0.72, h = 0.95): Hole => ({ s, y, w, h }),
    way = (s: number, y: number, w = 0.95, h = 1.85): Hole => ({ s, y, w, h, door });
  let flue: V3 | undefined;

  // ------------------------------------------------------------ which openings
  if (habit === 0) holes[0].push({ h: way(1.25, 0.1, 1.25, 1.8), o: { deep: 0.22 } }, { h: win(2.95, 3.0), o: { shutters: 1, box: true } }, { h: win(2.25, 5.45, 0.55, 0.75) }), holes[1].push({ h: win(2.0, 3.1), o: { shutters: -2 } }), holes[2].push({ h: win(2.2, 3.0) }), holes[3].push({ h: win(4.4, 3.1), o: { shutters: 2 } });
  if (habit === 1) holes[1].push({ h: way(4.4, S + 0.02) }, { h: win(1.9, S + 0.85, 0.95, 1.0), o: { shutters: -2, box: true } }), holes[0].push({ h: win(2.3, 4.15, 0.62, 0.82), o: { shutters: 1 } }), holes[2].push({ h: win(2.3, 1.9), o: { shutters: 2 } }), holes[3].push({ h: win(3.6, 1.9) });
  if (habit === 2) holes[0].push({ h: way(1.3, S + 0.02) }, { h: way(3.6, 0.1, 1.5, 1.85), o: { deep: 0.25 } }, { h: win(2.6, 5.35, 0.62, 0.85), o: { shutters: 2 } }), holes[1].push({ h: win(3.4, 3.3), o: { shutters: 2 } }), holes[2].push({ h: win(2.6, 3.4) }), holes[3].push({ h: win(3.0, 3.3), o: { shutters: -1 } });
  if (habit === 3) holes[0].push({ h: { ...way(1.6, S + 0.02, 0.9, 1.6), door: tone(skin[0], 0.92) } });
  if (habit === 4) holes[0].push({ h: way(1.0, S + 0.02) }, { h: win(3.0, 2.2, 0.72, 0.95), o: { shutters: 1 } }, { h: win(2.1, 4.95, 0.6, 0.8), o: { box: true } }), holes[3].push({ h: win(3.0, 2.4), o: { shutters: 2 } }), holes[2].push({ h: win(1.4, 2.5) });
  if (habit === 5) holes[0].push({ h: win(3.1, 3.6), o: { shutters: 1, box: true } }, { h: win(2.2, 6.0, 0.55, 0.78) }), holes[3].push({ h: win(1.6, 3.6), o: { shutters: 2 } }), holes[2].push({ h: win(2.2, 3.4) });

  // ------------------------------------------------------------ foot, walls and roof
  const doorIn = (h: Hole) => h.y < S - 0.3;
  if (habit === 3) {
    // up on four stones, each under a flat one, so that no mouse gets in
    for (const l of [-1, 1]) for (const w of [-1, 1]) {
      const p = U(l * (L / 2 - 0.35), 0, w * (W / 2 - 0.35));
      for (let i = 0, N = [1, 2, 3][D]; i < N; i++) chunk(Y.m, [p[0], lerp(0, S - 0.35, (i + 0.5) / N), p[2]], [0.34 - 0.1 * (i / N), ((S - 0.3) / N) * 0.62, 0.34 - 0.1 * (i / N)], 7 + i + l * 5 + w * 3, tone(STONE[1], 0.85 + 0.3 * h1(i + l + w)), D < 2);
      chunk(Y.m, [p[0], DEEP / 2, p[2]], [0.42, -DEEP * 0.62, 0.42], 3 + l + w * 5, STONE[0], true);
      chunk(Y.m, [p[0], S - 0.29, p[2]], [0.56, 0.1, 0.56], 23 + l * 5 + w, STONE[2], D < 2);
    }
    for (const w of [-1, 1]) timber(Y, U(-L / 2 - 0.25, S - 0.1, w * (W / 2 - 0.3)), U(L / 2 + 0.75, S - 0.1, w * (W / 2 - 0.3)), 0.24, 0.24, trim);
    for (const l of [-1, 0, 1]) timber(Y, U(l * (L / 2 - 0.1), S - 0.02, -W / 2 - 0.12), U(l * (L / 2 - 0.1), S - 0.02, W / 2 + 0.12), 0.18, 0.16, tone(trim, 1.1));
    quad(Y.m, [U(-L / 2, S - 0.03, -W / 2), U(L / 2, S - 0.03, -W / 2), U(L / 2, S - 0.03, W / 2), U(-L / 2, S - 0.03, W / 2)], [0, -1, 0], tone(trim, 0.5), 0.25);
    timber(Y, U(L / 2 + 0.38, S + 0.0, -W / 2 + 0.1), U(L / 2 + 0.38, S + 0.0, W / 2 - 0.1), 0.7, 0.07, tone(trim, 1.45));
  } else walls.forEach(([a, b, n], i) => masonry(a, b, n, 0, S, holes[i].filter((x) => doorIn(x.h)).map((x) => x.h)));
  walls.forEach(([a, b, n], i) => {
    const hs = holes[i].filter((x) => !doorIn(x.h)).map((x) => x.h),
      end = i % 2 === 0;
    clad(a, b, n, S, H, hs, end ? [W / 2, T] : undefined);
    for (const x of holes[i]) fill(a, b, n, x.h, x.o);
    if (!D) return;
    // the sill on the stone, the beam at the eaves
    const q = on(a, b, n),
      len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      gaps = holes[i].filter((x) => x.h.door && x.h.y > S - 0.3).map((x) => x.h);
    let s = -0.06;
    for (const g of [...gaps, null]) { const e = g ? g.s - g.w / 2 - 0.1 : len + 0.06; timber(Y, q(s, S + 0.02, 0.05), q(e, S + 0.02, 0.05), 0.16, 0.2, trim); if (g) s = g.s + g.w / 2 + 0.1; }
    if (end && habit !== 3) timber(Y, q(-0.04, H, 0.05), q(len + 0.04, H, 0.05), 0.12, 0.17, trim);
    // corner boards
    for (const e of [0.06, len - 0.06]) timber(Y, q(e, S + 0.1, 0.045), q(e, H + (end ? 0.1 : 0.2), 0.045), 0.15, 0.04, tone(trim, 1.12), n);
  });
  const fore = F.fore ?? 0.62,
    aft = 0.55,
    [l0, l1] = F.gable ? [-L / 2 - aft, L / 2 + fore] : [-L / 2 - aft, L / 2 + aft];
  if (habit !== 4) roofed(l0, l1, side(), side());
  ridgeCap(l0, l1, T + 0.12);
  // beams run out under a roof that stands far over its gable
  if (D) for (const [w, y] of [[0, T - 0.12], [W / 2 - 0.08, H + 0.02], [-W / 2 + 0.08, H + 0.02]]) { timber(Y, U(L / 2 - 0.1, y, w), U(l1 - 0.07, y, w), 0.16, 0.18, tone(trim, 1.1)); if (F.gable && fore > 0.9 && w) timber(Y, U(L / 2 + 0.03, y - 0.75, w), U(L / 2 + 0.7, y - 0.05, w), 0.11, 0.12, tone(trim, 1.05)); }

  // ------------------------------------------------------------ what is each one's own
  if (habit === 0) {
    flue = chimney(-1.0, 0.45, T - 1.2, T + 0.75);
    for (let i = 0; i < (D ? 2 : 1); i++) chunk(Y.m, U(L / 2 + 0.55 + i * 0.5, 0.0, -1.0 + 0.1 * i), [0.42 - 0.08 * i, 0.12, 0.6 - 0.12 * i], 31 + i, STONE[2], D < 2);
    wood(U(L / 2 - 1.4, 0, W / 2 + 0.62), dir(-1, 0, 0), dir(0, 0, 1), 2.4, 1.35);
    if (D) { const [a, b] = [U(L / 2 + 0.42, 0.42, 0.55), U(L / 2 + 0.42, 0.42, 1.85)]; timber(Y, a, b, 0.36, 0.07, tone(trim, 1.7)); for (const p of [a, b]) timber(Y, add(mix(p, a, 0.1), [0, -0.95, 0]), add(mix(p, a, 0.1), [0, -0.03, 0]), 0.3, 0.09, tone(trim, 1.3), dir(0, 0, 1)); }
  }
  if (habit === 1) {
    flue = chimney(-1.9, -0.35, T - 1.1, T + 0.8);
    // its door is up three steps, under a small roof on two posts; a dormer looks out over it
    const w0 = W / 2,
      ld = L / 2 - 4.4;
    stairs(U(ld, 0, w0 + 1.75), U(ld, S, w0 + 0.85), dir(1, 0, 0), 1.5, true);
    quad(Y.m, [U(ld - 0.75, S, w0), U(ld + 0.75, S, w0), U(ld + 0.75, S, w0 + 0.86), U(ld - 0.75, S, w0 + 0.86)], UP, tone(STONE[2], 1.05));
    for (const e of [-1, 1]) quad(Y.m, [U(ld + e * 0.75, S, w0), U(ld + e * 0.75, S, w0 + 0.86), U(ld + e * 0.75, DEEP, w0 + 0.86), U(ld + e * 0.75, DEEP, w0)], dir(e, 0, 0), STONE[1]);
    const V = (l: number, y: number, w: number) => U(ld + w, y, l),
      vd = (l: number, y: number, w: number) => norm(U(w, y, l)),
      line: Line = [[0, 3.95], [0.95, 3.0]];
    roofed(w0 + 0.02, w0 + 1.25, line, line, V, vd, 0, 40);
    if (D) for (const e of [-1, 1]) timber(Y, U(ld + e * 0.68, S, w0 + 0.78), U(ld + e * 0.68, 3.2, w0 + 0.78), 0.11, 0.11, tone(trim, 1.1), dir(0, 0, 1)), timber(Y, U(ld + e * 0.68, 3.16, w0), U(ld + e * 0.68, 3.16, w0 + 1.2), 0.1, 0.12, trim);
    const hw = 0.72,
      wf = 1.72,
      yOf = (w: number) => T + 0.12 - steep * w,
      wAt = (y: number) => (T + 0.12 - y) / steep,
      [y0, y1, y2] = [yOf(wf) - 0.05, yOf(wf) + 1.25, yOf(wf) + 2.1],
      x = 1.35,
      [a, b, n] = [U(x + hw, 0, wf), U(x - hw, 0, wf), dir(0, 0, 1)],
      h: Hole = win(hw, y0 + 0.28, 0.66, 0.85);
    clad(a, b, n, y0, y1, [h], [hw, y2 - 0.1]);
    fill(a, b, n, h);
    for (const e of [-1, 1]) quad(Y.m, [U(x + e * hw, y0, wf), U(x + e * hw, y1, wf), U(x + e * hw, y1, wAt(y1))], dir(e, 0, 0), tone(skin[0], 0.92));
    for (const e of [-1, 1]) {
      const at = (u: number, t: number): V3 => { const y = lerp(y2, y1 - 0.2, t); return U(x + e * lerp(0, hw + 0.2, t), y, lerp(wAt(y) - 0.05, wf + 0.3, u)); };
      shingled(at, UP, Math.hypot(hw + 0.2, y2 - y1 + 0.2), wf + 0.3 - wAt(y1), 60 + e);
      if (snow) lying(at, UP, wf + 0.3 - wAt(y1), () => 0.42 - 0.25 * snow, () => 1.02, 0.15, 70 + e);
      quad(Y.m, [at(1, 0), at(1, 1), add(at(1, 1), [0, -0.17, 0]), add(at(1, 0), [0, -0.22, 0])].map((p) => along(p, n, 0.02)), n, tone(trim, 1.2));
    }
    if (D) wood(U(-L / 2 + 2.0, 0, W / 2 + 0.6), dir(-1, 0, 0), dir(0, 0, 1), 1.7, 0.95);
  }
  if (habit === 2) {
    flue = chimney(-1.4, -0.5, T - 1.3, T + 0.75);
    // a gallery across its gable, under the roof run forward, with stairs up to it from the side
    const out = 1.35,
      [g0, g1, x] = [-W / 2 - 0.1, W / 2 + 0.1, L / 2 + out];
    for (let i = 0, N = [1, 3, 6][D]; i < N; i++) timber(Y, U(lerp(L / 2, x, (i + 0.5) / N), S, g0), U(lerp(L / 2, x, (i + 0.5) / N), S, g1), out / N - (D === 2 ? 0.015 : 0), 0.07, tone(trim, 1.5 + 0.2 * h1(i * 3)));
    for (let w = g0 + 0.15, i = 0; w <= g1; w += (g1 - g0 - 0.3) / 3, i++) { timber(Y, U(L / 2 - 0.05, S - 0.15, w), U(x + 0.06, S - 0.15, w), 0.16, 0.2, trim); if (D && i % 3 === 0) timber(Y, U(L / 2 + 0.04, S - 1.15, w), U(L / 2 + 0.95, S - 0.2, w), 0.12, 0.13, tone(trim, 1.05)); }
    const rail = (a: V3, b: V3, o: V3) => {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]),
        N = Math.max(2, Math.round(len / [1.4, 0.42, 0.2][D])),
        d = norm(sub(b, a));
      timber(Y, add(a, [0, 1.0, 0]), add(b, [0, 1.0, 0]), 0.13, 0.08, tone(trim, 1.2));
      if (D) timber(Y, add(a, [0, 0.14, 0]), add(b, [0, 0.14, 0]), 0.06, 0.08, trim);
      for (let i = 0; i < N; i++) { const c = add(mix(a, b, (i + 0.5) / N), [0, 0, 0]), w = (len / N) * (D ? 0.36 : 0.5); quad(Y.m, [along(add(c, [0, 0.1, 0]), d, -w), along(add(c, [0, 0.1, 0]), d, w), along(add(c, [0, 0.98, 0]), d, w), along(add(c, [0, 0.98, 0]), d, -w)], o, tone(skin[1], 0.82 + 0.2 * h1(i * 3.7))); }
    };
    rail(U(x, S, g1), U(x, S, g0), dir(1, 0, 0)), rail(U(L / 2, S, g0), U(x, S, g0), dir(0, 0, -1));
    for (const w of [g0, g1]) { timber(Y, U(x, S, w), U(x, H - 0.05, w), 0.15, 0.15, tone(trim, 1.1), dir(1, 0, 0)); }
    if (D) timber(Y, U(x, H - 0.02, g0 - 0.1), U(x, H - 0.02, g1 + 0.1), 0.16, 0.17, trim), timber(Y, U(L / 2, H - 0.02, g1), U(x + 0.1, H - 0.02, g1), 0.13, 0.15, trim), timber(Y, U(L / 2, H - 0.02, g0), U(x + 0.1, H - 0.02, g0), 0.13, 0.15, trim);
    stairs(U(L / 2 + out * 0.55, 0, g1 + 2.5), U(L / 2 + out * 0.55, S + 0.03, g1), dir(1, 0, 0), 0.95, false);
    if (D) { const e = [U(x - 0.12, 0, g1 + 2.4), U(x - 0.12, S, g1 + 0.05)]; stick(Y, add(e[0], [0, 0.95, 0]), add(e[1], [0, 1.0, 0]), 0.045, 0.045, tone(trim, 1.2)); for (const t of [0, 0.5]) stick(Y, add(mix(e[0], e[1], t), [0, t ? 0 : DEEP, 0]), add(mix(e[0], e[1], t), [0, 0.97, 0]), 0.05, 0.05, trim); }
    // bedding hung out to air over the rail
    for (const [w, c, c2] of [[1.1, "#8c4a3a", "#b98a5e"], [0.05, "#5f7280", "#a9a392"]] as [number, string, string][]) {
      const [N, M] = [[1, 2, 6][D], [1, 3, 7][D]],
        P = (i: number, j: number): V3 => { const u = i / N - 0.5, t = j / M, y = t < 0.2 ? 1.06 : 1.06 - (t - 0.2) * (0.95 + 0.06 * Math.sin(i * 2.1 + w)); return U(x + (t < 0.2 ? lerp(-0.1, 0.09, t / 0.2) : 0.1 + 0.02 * Math.sin(i * 1.9 + j)), S + y, w + u * (0.86 - 0.04 * t)); };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) quad(Y.m, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], along(dir(1, 0.1, 0), dir(0, 0, 1), 0.25 * Math.sin(i * 2.4)), tone(hex(j % 3 === 2 || (D < 2 && j === 1) ? c2 : c), 0.95 + 0.08 * Math.sin(i * 2.4)));
    }
  }
  if (habit === 3) {
    // a ladder to it, and what is kept dry under it
    const [a, b] = [U(L / 2 + 1.55, 0, 0), U(L / 2 + 0.78, S + 0.75, 0)];
    for (const w of [-0.24, 0.24]) stick(Y, add(a, U(0, 0, w)), add(b, U(0, 0, w * 0.9)), 0.045, 0.04, tone(trim, 1.5));
    for (let i = 0, N = [3, 6, 7][D]; i < N; i++) { const p = mix(a, b, (i + 0.6) / N); stick(Y, add(p, U(0, 0, -0.25)), add(p, U(0, 0, 0.25)), 0.028, 0.028, tone(trim, 1.75), { sides: 3 }); }
    wood(U(L / 2 - 0.95, 0, W / 2 - 0.62), dir(-1, 0, 0), dir(0, 0, 1), 1.75, 0.8);
  }
  if (habit === 4) {
    // its roof runs on down over a wood store at one side
    const w1 = W / 2 - 0.12,
      yb = T + 0.12 - steep * w1,
      far = W / 2 + 2.55,
      ye = yb - 0.72 * (far - w1);
    roofed(l0, l1, [[0, T + 0.12], [w1, yb], [far, ye]], side());
    flue = chimney(-0.9, -0.4, T - 1.2, T + 0.75);
    const N = 3;
    for (let i = 0; i <= N; i++) { const l = lerp(-L / 2 + 0.05, L / 2 - 0.05, i / N); timber(Y, U(l, DEEP, far - 0.55), U(l, ye + 0.22, far - 0.55), 0.17, 0.17, tone(trim, 1.1), dir(1, 0, 0)); if (D) timber(Y, U(l, yb - 0.24, w1), U(l, ye - 0.04 + 0.1, far - 0.2), 0.12, 0.14, trim); }
    timber(Y, U(-L / 2 - 0.2, ye + 0.26, far - 0.55), U(L / 2 + 0.3, ye + 0.26, far - 0.55), 0.16, 0.18, trim);
    wood(U(L / 2 - 0.25, 0, far - 0.75), dir(-1, 0, 0), dir(0, 0, 1), 3.4, 1.25);
    // boards close its far end; a sledge for hay leans in the front
    clad(U(-L / 2, 0, W / 2), U(-L / 2, 0, far - 0.55), dir(-1, 0, 0), 0.15, ye + 0.16, [], [0, yb - 0.42], false);
    stairs(U(L / 2 + 1.35, 0, -W / 2 + 1.0), U(L / 2 + 0.02, S + 0.02, -W / 2 + 1.0), dir(0, 0, 1), 1.35, true);
    if (D) for (const e of [0, 0.75]) { const p = (t: number, o: number): V3 => U(L / 2 + 0.12 + 0.55 * (1 - t) + o, 2.05 * t, W / 2 + 0.35 + e); timber(Y, p(0, 0), p(0.86, 0), 0.06, 0.1, tone(trim, 1.6), dir(1, 0, 0)); timber(Y, p(0.86, 0), p(1, 0.16), 0.06, 0.09, tone(trim, 1.6), dir(1, 0, 0)); if (!e) for (const t of [0.12, 0.32, 0.52, 0.72]) timber(Y, p(t, 0.07), add(p(t, 0.07), U(0, 0, 0.75)), 0.05, 0.1, tone(trim, 1.35), dir(1, 0, 0)); }
  }
  if (habit === 5) {
    flue = chimney(-0.7, -0.5, T - 1.3, T + 0.8);
    // a lower part at its side, at right angles, with the door in it
    const [wl, lw, h2, t2] = [W / 2 + 3.3, 1.75, 3.05, 5.7],
      x = 0.55,
      s2 = (t2 - h2) / lw,
      V = (l: number, y: number, w: number) => U(x + w, y, l),
      vd = (l: number, y: number, w: number) => norm(U(w, y, l)),
      A: [V3, V3, V3, boolean][] = [[U(x + lw, 0, W / 2), U(x + lw, 0, wl), dir(1, 0, 0), false], [U(x + lw, 0, wl), U(x - lw, 0, wl), dir(0, 0, 1), true], [U(x - lw, 0, wl), U(x - lw, 0, W / 2), dir(-1, 0, 0), false]],
      hh: { h: Hole; o?: { shutters?: number; box?: boolean; deep?: number } }[][] = [[{ h: way(1.15, 0.72, 0.98, 1.85) }, { h: win(2.65, 1.45, 0.62, 0.8) }], [{ h: win(1.75, 1.45, 0.8, 0.9), o: { shutters: 2 } }], []];
    A.forEach(([a, b, n, end], i) => {
      masonry(a, b, n, 0, 0.7, []);
      clad(a, b, n, 0.7, h2, hh[i].map((q) => q.h), end ? [lw, t2] : undefined, true);
      for (const q of hh[i]) fill(a, b, n, q.h, q.o);
      if (D) { const q = on(a, b, n), len = Math.hypot(b[0] - a[0], b[2] - a[2]); for (const e of [0.06, len - 0.06]) timber(Y, q(e, 0.7, 0.045), q(e, h2 + 0.1, 0.045), 0.14, 0.04, tone(trim, 1.12), n); let s = -0.05; for (const g of [...hh[i].filter((z) => z.h.door).map((z) => z.h), null]) { const e = g ? g.s - g.w / 2 - 0.1 : len + 0.05; timber(Y, q(s, 0.72, 0.05), q(e, 0.72, 0.05), 0.15, 0.18, trim); if (g) s = g.s + g.w / 2 + 0.1; } }
    });
    const line: Line = [[0, t2 + 0.1], [lw - 0.1, t2 + 0.1 - s2 * (lw - 0.1)], [lw + 0.6, t2 + 0.1 - s2 * (lw - 0.1) - s2 * 0.55 * 0.7]];
    roofed(W / 2 - 0.02, wl + 0.6, line, line, V, vd, 0.03, 80);
    stairs(U(x + lw + 1.2, 0, W / 2 + 1.15), U(x + lw + 0.02, 0.72, W / 2 + 1.15), dir(0, 0, 1), 1.45, true);
    if (D) wood(U(-L / 2 + 0.2, 0, -W / 2 - 0.62), dir(1, 0, 0), dir(0, 0, -1), 2.2, 1.2);
  }
  return { out: built(Y, [0, 0], 0), flue };
}

/** Where the smoke comes out of `timberhouse`, in its own frame; none from the store on its stones. */
export const timberFlue = (seed: number, P: Params = {}): V3 | undefined => raise(seed, { ...P, detail: 0 }).flue;
export const TIMBER_BUDGET: Record<string, number[]> = { timberhouse: [500, 3200, 15500] };
/** The houses of a mountain hamlet. */
export const TIMBER: Record<string, Model> = { timberhouse: (seed, P) => raise(seed, P).out };
