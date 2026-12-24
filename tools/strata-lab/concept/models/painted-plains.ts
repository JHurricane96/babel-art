// What stands in the long grass of the golden plains, between the great flat trees: a low, wide, dry bush, and last year's tall
// stalks. Both are browner and darker than the grass, so that they tell from afar, and none of them has a trunk under a round top:
// that reads as a tree far off.
//
// `LANDS.drybush(seed, { detail, h })`, `LANDS.deadstalks(seed, { detail, h })`: detail 2 near, 1 middle, 0 far; seeds 0 to 5.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { across, colours, curve, dab, detailOf, h1, habitOf, r_, tall } from "./painted-kit";
import { twigs } from "./painted-shrubs";
import type { Model } from "./types";

export const PLAINS_BUDGET: Record<string, number[]> = { drybush: [170, 560, 4200], deadstalks: [170, 560, 2600] };

const GREY = ["#4b4137", "#7a6d5e", "#a59a86"];
/** The bush: dense to the ground, its edge broken by dead twigs. Every habit has its own outline and its own dry colour. */
const drybush = twigs({
  h: [1.3, 1.9],
  most: PLAINS_BUDGET.drybush,
  lobes: 7,
  spread: 1.15,
  size: 0.6,
  fall: 0.6,
  brush: 0.25,
  mid: 1.04,
  per: 8,
  bare: 0.14,
  girth: 0.02,
  dead: 5,
  // (dense: near by, what is seen between its leaves is more of itself, never the grass behind)
  core: 0.74,
  leaf: 0.22,
  wide: 0.6,
  off: 0.7,
  leaves: ["#504932", "#786d46", "#998e58", "#c4b67a"],
  bark: GREY,
  six: [
    // a broad mound, all shoulders
    {},
    // cropped flat by whatever eats it: a table, wide and low, ragged at its rim
    { h: [1.1, 1.5], lobes: 10, spread: 1.75, size: 0.62, fall: 0.12, brush: 0.05, dead: 3, leaves: ["#5f533a", "#8b784c", "#a49665", "#cbc08f"] },
    // laid over by the wind, long on one side
    { h: [1.3, 1.8], lobes: 8, spread: 1.2, size: 0.58, fall: 0.8, blown: 1.5, dead: 4, leaves: ["#61402c", "#95643d", "#b5854d", "#d7ad6c"], bark: ["#4a3326", "#79583f", "#a08063"] },
    // half of it dead, and silver
    { h: [1.5, 2.1], lobes: 6, spread: 1, size: 0.56, fall: 0.45, dead: 15, half: 1, leaves: ["#53503a", "#7c7a58", "#9b9971", "#c0be96"] },
    // old: died out in its middle and grown on in a ring
    { h: [1.1, 1.6], lobes: 9, spread: 1.55, size: 0.5, fall: 0.7, ring: 1, dead: 6, leaves: ["#634a32", "#8d6a42", "#a98859", "#ceb27e"] },
    // a thicket of straight wands
    { h: [1.7, 2.3], lobes: 6, spread: 0.85, size: 0.42, fall: 0.35, brush: 0.92, per: 11, bare: 0.25, leaf: 0.22, wide: 0.28, off: 0.35, dead: 8, leaves: ["#564731", "#847847", "#a19956", "#cec47f"] },
  ],
});

/** A clump of last year's stalks: six plants of dry country as they stand dead. */
const deadstalks: Model = (seed, P) => {
  const detail = detailOf(P),
    habit = habitOf(seed),
    R = rng(Math.floor(seed) * 7717 + 31),
    H = tall(P, R, [1.5, 1.8, 1.5, 1.9, 1.3, 1.7][habit], [2.2, 2.7, 2.2, 2.6, 1.9, 2.5][habit]),
    ph = R() * 60,
    way = R() * TAU,
    most = PLAINS_BUDGET.deadstalks[detail],
    m = new Mesh("foliage"),
    stalkC = colours(...[["#5a4630", "#9a8058", "#c9b184"], ["#4b3a28", "#7f6342", "#a88a5e"], ["#54402c", "#8c6f48", "#bb9c6c"], ["#6d5836", "#ad9159", "#d8c088"], ["#4a2718", "#7f4427", "#a96a40"], ["#4a3a2a", "#80684a", "#ab9068"]][habit]),
    headC = colours(...[["#5e4a34", "#9d8056", "#af9468"], ["#3a2c21", "#6a523a", "#a18054"], ["#402f22", "#7b5b3f", "#9a7850"], ["#af9968", "#cdb786", "#f3e4ba"], ["#592c1f", "#9d5134", "#b26f4a"], ["#413125", "#785b3e", "#b58d60"]][habit]),
    n = Math.round([[7, 9, 11], [5, 6, 7], [6, 8, 10], [8, 11, 15], [7, 10, 13], [6, 7, 9]][habit][detail]),
    wide = H * [0.2, 0.17, 0.2, 0.14, 0.24, 0.16][habit],
    thick = H * [0.011, 0.014, 0.009, 0.006, 0.01, 0.01][habit] * [1.8, 1.4, 1][detail],
    bend = (y: number) => clamp(y / H) ** 1.5,
    room = (k: number) => m.tris + k <= most,
    stroke = (a: V3, b: V3, w: number, n0: V3, cs: V3[], x0: number, x1: number, side?: V3) => dab(m, a, b, side ?? across(norm(sub(b, a)), ph + a[0] * 9), w, n0, ramp(cs, x0), ramp(cs, x1), bend(a[1]), bend(b[1]), 0.55 + 0.45 * clamp(b[1] / H)),
    /** A stalk through `ps`: two strips across one another, so that it has a width from every side. */
    stalk = (ps: V3[], r: number, k: number, cs = stalkC) => {
      const at = Array.from({ length: k + 1 }, (_, i) => curve(ps, i / k)),
        t = norm(sub(at[k], at[0])),
        s0 = across(t, ph);
      for (const [q, side] of (detail === 2 ? [s0, norm(cross(t, s0))] : [s0]).entries())
        for (let i = 0; i < k; i++) {
          if (!room(2)) return;
          const w = (s: number) => r * (1.15 - 0.75 * s),
            c = (s: number) => ramp(cs, 0.12 + 0.7 * s + 0.14 * q),
            nn = norm(add(mul(cross(side, t), q ? 1 : -1), [0, 0.5, 0])),
            v = (s: number, p: V3, e: number) => m.v(along(p, side, w(s) * e), c(s), norm(add(nn, mul(side, 0.6 * e))), bend(p[1]), 0.5 + 0.5 * clamp(p[1] / H));
          const [a, b] = [i / k, (i + 1) / k];
          m.quad(v(a, at[i], -1), v(a, at[i], 1), v(b, at[i + 1], 1), v(b, at[i + 1], -1));
        }
    };
  /** What fills a head: a spindle about the way from `a` to `b`, widest at `s`. Six triangles. */
  const spindle = (a: V3, b: V3, r: number, s: number, x: number) => {
    if (!room(6)) return;
    const t = norm(sub(b, a)),
      o = across(t, 1),
      q = norm(cross(t, o)),
      ring = [0, 1, 2].map((k) => norm(add(mul(o, Math.cos(k * 2.094)), mul(q, Math.sin(k * 2.094))))),
      at0 = mix(a, b, s),
      v = (p: V3, x0: number, n0: V3) => m.v(p, ramp(headC, x0), n0, bend(p[1]), 0.8),
      foot = v(a, x - 0.1, ring[0]),
      tip = v(b, x + 0.3, UP),
      mid = ring.map((d, k) => v(along(at0, d, r * (0.85 + 0.3 * h1(k + a[0] * 7))), x + 0.1 * k, d));
    for (let k = 0; k < 3; k++) m.tri(foot, mid[(k + 1) % 3], mid[k]), m.tri(mid[k], mid[(k + 1) % 3], tip);
  };
  // the stalks first, tallest in the middle; one or two broken over
  const segs = [1, 2, 4][detail];
  for (let i = 0; i < n; i++) {
    const e = (k: number) => h1(i * 5.3 + k * 1.7 + ph),
      a = way + i * 2.39996,
      q = Math.sqrt((i + 0.3) / n),
      foot = mul(azel(a, 0), wide * q * (0.7 + 0.5 * e(1))),
      high = H * (i ? 1 - 0.36 * q * e(2) - 0.1 * e(3) : 1),
      lean = add(mul(azel(a, 0), H * (0.05 + 0.16 * q) * (0.5 + e(4))), mul(azel(way, 0), 0.07 * H)),
      broken = i % 5 === 3 && habit !== 1,
      top = add(foot, add(lean, [0, high, 0])),
      ps: V3[] = broken ? [foot, add(mix(foot, top, 0.3), mul(azel(a + 2, 0), 0.02 * H)), mix(foot, top, 0.58)] : [foot, add(mix(foot, top, 0.35), mul(lean, -0.22)), add(mix(foot, top, 0.72), mul(lean, -0.12)), top],
      end = ps[ps.length - 1],
      up = norm(sub(end, ps[ps.length - 2])),
      side = across(up, a),
      s2 = norm(cross(up, side)),
      round = (w: number): V3 => norm(add(mul(side, Math.cos(w)), mul(s2, Math.sin(w))));
    stalk(ps, thick * (0.8 + 0.4 * e(5)), segs);
    if (broken) {
      // the rest of it hangs down from the break
      const hang = add(end, add(mul(azel(a + 0.5, 0), 0.2 * H), [0, -0.3 * H, 0]));
      stalk([end, add(mix(end, hang, 0.4), [0, 0.07 * H, 0]), hang], thick * 0.7, Math.max(1, segs - 1));
      continue;
    }
    const each = Math.floor((most - m.tris - (n - i - 1) * segs * (detail === 2 ? 4 : 2)) / (n - i) - (detail ? 4 : 1));
    if (habit === 0) {
      // the ribs of a great umbel, and a small round of seed at the end of each
      const ribs = Math.max(4, Math.min([5, 8, 13][detail], Math.floor(each / (detail === 2 ? 6 : detail ? 2 : 1)))),
        r = H * (0.1 + 0.06 * e(6)) * (i ? 1 : 1.25);
      for (let k = 0; k < ribs; k++) {
        const o = round((k / ribs) * TAU + e(7) * 6),
          far = r * (0.8 + 0.35 * h1(k * 3.1 + i + ph)),
          tip = add(along(end, o, far), mul(up, r * (0.62 + 0.2 * h1(k + i)))),
          t = norm(sub(tip, end));
        if (detail) stroke(end, along(tip, t, 0.004), thick * 0.8, norm(add(o, UP)), stalkC, 0.4, 0.75);
        const w = r * [1.15, 0.62, 0.3][detail];
        // (from afar an umbrella blown out: each rib a fan, dark below and light at its rim)
        if (detail < 2) stroke(along(tip, up, 0.05 * r), mix(end, tip, detail ? 0.45 : 0), w, norm(add(UP, mul(o, 0.4))), headC, 0.8 + 0.2 * h1(k + i), 0.3);
        else for (let b = 0; b < 4; b++) { const oo = azel(b * 1.57 + k, 0.55); stroke(along(tip, up, -r * 0.06), along(tip, oo, w), w * 0.62, norm(add(UP, mul(oo, 0.5))), headC, 0.3, 0.6 + 0.4 * h1(b + k * 1.7)); }
      }
    } else if (habit === 1) {
      // a dark candle, thick with seed, its top bent a little: and small ones beside it
      const cands = detail && i % 2 === 0 ? 3 : 1;
      for (let c = 0; c < cands; c++) {
        const b0 = c ? add(mix(foot, end, 0.6), mul(round(c * 3.1 + e(7)), 0.01 * H)) : mix(foot, end, 0.6),
          b1 = c ? add(b0, add(mul(round(c * 3.1 + e(7)), 0.09 * H), [0, 0.24 * H, 0])) : along(end, up, 0.03 * H),
          r = H * 0.026 * (c ? 0.65 : 1) * [1.15, 1.1, 1][detail],
          k = Math.max(3, Math.floor(each / cands) - 6);
        spindle(b0, b1, r * (detail === 2 ? 0.75 : 1), 0.3, 0.25);
        for (let j = 0; j < k && room(1); j++) {
          const s = detail ? j / k : (j + 0.4) / k,
            o = round(j * 2.39996 + e(8) * 6),
            p = along(mix(b0, b1, s), o, r * 0.35 * (1 - 0.6 * s)),
            l = r * (detail === 2 ? 1.5 : 2.6) * (1 - 0.62 * s ** 2) * (0.8 + 0.4 * h1(j * 1.3 + i));
          stroke(p, add(along(p, o, l * 0.85), mul(up, l * 0.8)), l * (detail === 2 ? 0.75 : 1.1), norm(add(o, [0, 0.25, 0])), headC, 0.15 + 0.2 * h1(j), 0.5 + 0.5 * h1(j * 2.1 + i));
        }
      }
    } else if (habit === 2) {
      // it branches, and each branch holds up a spiny head
      const arms = detail ? 4 : 2,
        k = Math.floor((each - arms * (detail === 2 ? 4 : 2)) / arms) - 6;
      for (let c = 0; c < arms; c++) {
        const s = c ? 0.5 + 0.14 * c : 1,
          b = c ? curve(ps, s) : end,
          o = round(c * 2.2 + e(7) * 6),
          tip = c ? add(b, add(mul(o, 0.1 * H * (1.15 - s * 0.5)), [0, H * (0.17 + 0.05 * e(c)), 0])) : end;
        if (c) stalk([b, add(mix(b, tip, 0.45), mul(o, 0.025 * H)), tip], thick * 0.55, detail === 2 ? 1 : 1);
        const r = H * 0.036 * (c ? 0.8 : 1.05) * [1.7, 1.25, 1][detail],
          mid = along(tip, UP, r * 0.8);
        spindle(along(mid, UP, -r * 1.1), along(mid, UP, r * 1.35), r * [1.1, 0.9, 0.7][detail], 0.5, 0.25);
        for (let j = 0; j < k && room(1); j++) {
          const d = azel(j * 2.39996 + e(9) * 6, Math.asin(lerp(0.98, -0.75, (j + 0.5) / k)));
          stroke(along(mid, d, r * 0.25), along(mid, d, r * (detail === 2 ? 1.45 + 0.5 * h1(j) : 1.35)), r * (detail === 2 ? 0.75 : 1.5), d, headC, 0.2 + 0.2 * d[1], 0.62 + 0.3 * d[1]);
        }
      }
    } else if (habit === 3) {
      // a plume of dry grass, blown to one side
      const k = Math.max(2, each - (detail < 2 ? 6 : 0)),
        to = norm(add(azel(way, 0), mul(azel(a, 0), 0.4)));
      if (detail < 2) spindle(mix(foot, end, 0.72), along(end, up, 0.05 * H), H * 0.034, 0.4, 0.45);
      for (let j = 0; j < k && room(1); j++) {
        const s = (j + 0.5) / k,
          p = mix(mix(foot, end, 0.72), along(end, up, 0.02 * H), s),
          o = norm(add(round(j * 2.39996), mul(to, 0.9))),
          l = H * 0.12 * (0.55 + Math.sin(Math.PI * (0.2 + 0.75 * s)) * 0.7) * (0.75 + 0.5 * h1(j * 1.9 + i));
        stroke(p, add(along(p, o, l * 0.55), add(mul(up, l * 0.62), [0, -l * 0.16, 0])), l * [0.75, 0.42, 0.24][detail], norm(add(o, [0, 0.5, 0])), headC, 0.2 + 0.25 * s, 0.6 + 0.4 * h1(j * 2.7));
      }
    } else if (habit === 4) {
      // dock: rust-red seed crowded up the upper half, on short branches that hold close
      const k = Math.max(3, each - 6);
      spindle(curve(ps, 0.4), along(end, up, 0.03 * H), H * [0.04, 0.03, 0.016][detail], 0.35, 0.2);
      for (let j = 0; j < k && room(1); j++) {
        const s = (j + 0.5) / k,
          arm = j % 4,
          o = round(arm * 1.57 + e(7) * 6 + 0.5 * h1(j)),
          y = 0.42 + 0.56 * s,
          p = add(curve(ps, y), mul(o, (arm ? 0.055 : 0.012) * H * Math.sin(Math.PI * Math.min(1, s * 1.05)) * (0.4 + h1(j * 3.7)))),
          l = H * 0.036 * (1.15 - 0.5 * s) * [2.4, 1.5, 1][detail] * (0.8 + 0.4 * h1(j * 1.1));
        stroke(p, add(along(p, o, l * 0.7), mul(up, l * 0.75)), l * 0.95, norm(add(o, [0, 0.45, 0])), headC, 0.12 + 0.3 * h1(j * 2.3), 0.45 + 0.55 * h1(j * 1.7 + i));
      }
    } else {
      // round whorls one above another, strung on the stalk, smaller and closer upward
      const balls = detail ? 4 : 3,
        k = Math.max(3, Math.floor(each / balls) - 6);
      for (let c = 0; c < balls; c++) {
        const s = [1, 0.84, 0.66, 0.45][c] - 0.03 * e(c),
          r = H * [0.028, 0.038, 0.043, 0.036][c] * [1.5, 1.15, 1][detail],
          mid = curve(ps, s);
        spindle(along(mid, up, -r * 0.95), along(mid, up, r * 0.95), r * [1.2, 0.95, 0.75][detail], 0.5, 0.25);
        for (let j = 0; j < k && room(1); j++) {
          const d = azel(j * 2.39996 + c + e(9) * 6, Math.asin(lerp(0.8, -0.85, (j + 0.5) / k)) * 0.8);
          stroke(along(mid, d, r * 0.3), along(mid, d, r * (1.25 + 0.4 * h1(j + c))), r * (detail === 2 ? 0.72 : 1.35), d, headC, 0.12 + 0.2 * d[1], 0.6 + 0.35 * d[1] + 0.1 * h1(j));
        }
      }
    }
  }
  // withered leaves about its foot, what is left of the budget
  const left = most - m.tris,
    leaves = Math.min(left, [14, 50, 170][detail]);
  for (let i = 0; i < leaves; i++) {
    const e = (k: number) => h1(i * 2.9 + k * 1.3 + ph + 7),
      a = way + i * 2.39996,
      foot = mul(azel(a, 0), wide * (0.35 + 0.8 * e(1))),
      l = H * (0.12 + 0.2 * e(2)) * [1.3, 1.1, 1][detail],
      d = azel(a + 0.8 * (e(3) - 0.5), lerp(0.25, 1.25, e(4))),
      mid = along(foot, d, l),
      c = i % 3 ? stalkC : headC;
    stroke(foot, add(mid, [0, -0.12 * l, 0]), l * [0.34, 0.2, 0.13][detail], norm(add(d, UP)), c, 0.05 + 0.2 * e(5), 0.45 + 0.5 * e(6));
  }
  return [m.done()];
};

export const PLAINS: Record<string, Model> = { drybush, deadstalks };
