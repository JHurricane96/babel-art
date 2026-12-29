// The painted land's peafowl: the cock with its train lying behind it, the same cock at its dance, and the hen. Made with the tall birds'
// builder (painted-waders.ts); the train is its own: every feather goes from the rump to its own length and ends in an eye, so that the
// eyes lie over the fan as they grow, no two in a row.
//
//   peacock        walk, run, graze, raise as every beast has them; the train trails and swings after it
//   peacock-dance  raise: from standing with the train down (0) to the fan up (1). graze: the fan up, standing, shivering (goes round).
//                  walk: small steps with the fan up, for turning about. run: as the peacock's (it may be put to flight out of its dance).
//                  Its points are the peacock's, one for one: `raise` at 0 is the peacock's `raise` at 1, so the one may be changed for the other there.
//   peahen         walk, run, graze, raise
//
// Metres, facing +x, the ground at 0. No eyes (its own); those of its train are what it is for.
import { clamp, hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, type ClipName, type Posed, type Slice } from "./beast-kit";
import { wade, type Bird, type Wader } from "./painted-waders";

const DEG = Math.PI / 180,
  TAU = Math.PI * 2,
  h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); },
  cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const C = {
  blue: hex("#1d3f86"), deep: hex("#17305f"), sheen: hex("#1f6f7c"), back: hex("#4f6b35"), gold: hex("#7d7a35"), bar: hex("#a89a7e"), dark: hex("#2c2a28"), rust: hex("#9a6238"), leg: hex("#7b7166"),
  white: hex("#cfccc2"), under: hex("#6f6558"), stalk: hex("#5f6d33"), bronze: hex("#7a5a2c"),
  // (its fan: a clear green that goes over into bronze; it was olive, and black in dull light)
  leaf: hex("#769948"), moss: hex("#588549"), glint: hex("#a08b40"),
  pupil: hex("#18246a"), ring: hex("#2aa3b2"), copper: hex("#9a622b"), rim: hex("#8d9645"),
};
/** How its train is held: how far up (0 lies behind, 1 a fan), how far it has gone in its shiver (0-1, or -1: still), and how it swings to the side behind (m at its end). */
interface Train { up: number; shiver: number; swing: number; walk: number }
const LONG = 1.22, SHORT = 0.36;

function train(k: Bird, T: Train) {
  const { m, seen, detail } = k,
    N = [22, 40, 84][detail],
    segs = [1, 3, 5][detail],
    sides = [6, 6, 8][detail],
    rings: [number, V3][] = [
      [[0.62, C.ring], [1, C.copper]] as [number, V3][],
      [[0.38, C.pupil], [0.6, C.ring], [1, C.rim]] as [number, V3][],
      [[0.36, C.pupil], [0.5, C.ring], [0.76, C.copper], [1, C.rim]] as [number, V3][],
    ][detail],
    big = [1.9, 1.42, 1][detail],
    // it goes up first, and opens as it comes up
    lift = smooth(0, 0.7, T.up),
    open = lerp(0.03, 1, smooth(0.28, 1, T.up)),
    // folded, they lie over one another round the back of a low arch, broad in the middle and drawn in at the end
    fold = 1 - smooth(0.2, 0.75, T.up),
    root = k.B(-0.17, 0.115);
  /** Where a feather of the train is at `r` from its root, and which way it goes and faces there. `q` -1..1: across the fan; `off` how far before the others. */
  const along = (q: number, r: number, off: number, i: number) => {
      const shake = T.shiver < 0 ? 0 : 0.016 * Math.sin(T.shiver * TAU * 4 + i * 2.4) * smooth(0.2, 1, r / LONG),
        a = (q * 103 * open + (T.shiver < 0 ? 0 : 3 * Math.sin(T.shiver * TAU))) * DEG + shake,
        n = 8;
      let p = root,
        d: V3 = [-1, 0, 0],
        up: V3 = [0, 1, 0];
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.5) / n) * (r / LONG),
          pitch = lerp(lerp(-31, -7, smooth(0, 0.8, t)), lerp(86, 104, t), lift) * DEG;
        up = [Math.sin(pitch), Math.cos(pitch), 0];
        d = [-Math.cos(pitch) * Math.cos(a), Math.sin(pitch) * Math.cos(a), Math.sin(a)];
        p = add(p, d, r / n);
      }
      const t = r / LONG;
      const round = q * 98 * DEG, wide = 0.05 + 0.105 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.8 * t)), high = wide * 0.62;
      p = add(p, up, off + 0.11 * t * t * lift + fold * (high * Math.cos(round) - 0.02));
      p = add(p, [0, 0, 1], fold * wide * Math.sin(round));
      p = [p[0], Math.max(p[1], 0.012 + off * 0.4), p[2] + (1 - lift) * T.swing * t * t * Math.sin(T.walk * TAU - 1.6 * t)];
      return { p, d, up: norm(add(add([0, 0, 0], up, Math.cos(round * fold * 0.85)), [0, 0, 1], Math.sin(round * fold * 0.85))) };
    },
    /** A strip of a feather, seen from both sides. */
    strip = (q: number, from: number, to: number, off: number, i: number, wide: (t: number) => number, c: (t: number) => V3, back: V3, n: number) => {
      const rows = Array.from({ length: n + 1 }, (_, j) => {
        const t = j / n, o = along(q, lerp(from, to, t), off, i), e = norm(cross(o.d, o.up)), w = wide(t);
        const f = [1, -1].map((s) => m.v(add(add(o.p, e, w * s), o.up, -0.12 * w), c(t), norm(add(o.up, e, 0.35 * s)))),
          b = [1, -1].map((s) => m.v(add(add(o.p, e, w * s), o.up, -0.12 * w - 0.003), tone(back, 0.9 + 0.2 * t), norm(add([-o.up[0], -o.up[1], -o.up[2]], e, 0.35 * s))));
        seen(0.05 * t * t, i * 0.37);
        return [f, b];
      });
      for (let j = 1; j <= n; j++) {
        const [a, z] = [rows[j - 1], rows[j]];
        m.quad(a[0][1], a[0][0], z[0][0], z[0][1]);
        // (cut along the same diagonal as its front: cut along the other, the back came through it in pale patches)
        m.quad(a[1][1], z[1][1], z[1][0], a[1][0]);
      }
    };
  // the stiff brown tail that holds it up from behind
  each([4, 7, 11][detail], (t, i) => strip(lerp(-0.62, 0.62, t), 0, 0.44 + 0.06 * Math.sin(Math.PI * t), -0.02 - 0.035 * lift, 200 + i, (s) => 0.012 + 0.03 * Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.8)), (s) => tone(C.under, 0.8 + 0.1 * s), C.under, [1, 2, 3][detail]));
  // the loose barbs of all its feathers together: a closed green ground behind the eyes, ragged at its edge. (Without it the fan was a handful of rods from 20 m on.)
  const W = [13, 19, 29][detail];
  each(W, (t, i) => {
    const r = LONG * (0.9 + 0.07 * h1(i + 61) - 0.03 * (i % 2)), own = 0.9 + 0.2 * h1(i + 23), half = Math.sin((103 * DEG * open) / (W - 1)) * 1.16;
    strip(lerp(-0.985, 0.985, t), 0.02, r, -0.006 - 0.004 * (i % 2), 300 + i, (s) => Math.max(0.012 + 0.012 * s, r * s * half) * (1 - 0.62 * smooth(0.86, 1, s)), (s) => tone(mix(mix(C.glint, C.moss, smooth(0.1, 0.42, s)), C.leaf, smooth(0.4, 0.9, s)), own * (0.92 + 0.12 * s)), C.under, [3, 4, 5][detail]);
  });
  for (let i = 0; i < N; i++) {
    const g = (i + 0.5) / N,
      r = lerp(SHORT ** 2.6, LONG ** 2.6, 1 - g) ** (1 / 2.6),
      q = (((i * 0.618034 + 0.31) % 1) * 2 - 1) * (0.985 + 0.03 * h1(i)),
      long = r * (0.97 + 0.06 * h1(i + 40)),
      off = 0.055 * (1 - r / LONG) + 0.0007 * (i % 7),
      own = 0.86 + 0.28 * h1(i + 7),
      size = (0.034 + 0.021 * (r / LONG)) * big;
    strip(q, 0.02, long - size * 0.5, off, i, (t) => (0.009 + [0.022, 0.03, 0.036][detail] * smooth(0.05, 0.75, t) - 0.012 * smooth(0.8, 1, t)) * [1.2, 1.2, 1][detail] * (0.7 + 0.45 * (r / LONG)), (t) => tone(mix(mix(C.gold, C.leaf, smooth(0, 0.4, t)), C.glint, 0.7 * smooth(0.45, 1, t)), own), C.under, segs);
    const o = along(q, long, off + 0.004, i),
      // (each turned a little its own way, as they catch the light one by one)
      e0 = norm(cross(o.d, o.up)),
      nn = norm(add(add(o.up, e0, 0.3 * (h1(i + 3) - 0.5)), o.d, 0.3 * (h1(i + 5) - 0.5))),
      at = (s: number, a: number) => add(add(o.p, o.d, size * 1.3 * s * Math.cos(a) + size * 0.16 * (1 - s)), e0, size * s * Math.sin(a)),
      mid = m.v(add(at(0, 0), nn, 0.002), tone(detail ? C.pupil : C.deep, own), nn);
    let last: number[] = [];
    for (const [s, c] of rings) {
      const row = Array.from({ length: sides }, (_, j) => m.v(at(s, (j / sides) * TAU), tone(c, own), nn));
      if (!last.length) for (let j = 0; j < sides; j++) m.tri(mid, row[(j + 1) % sides], row[j]);
      else for (let j = 0; j < sides; j++) m.quad(last[j], last[(j + 1) % sides], row[(j + 1) % sides], row[j]);
      last = row;
    }
    // its back, plain
    const nb: V3 = [-nn[0], -nn[1], -nn[2]],
      far = m.v(add(at(0, 0), nn, -0.003), C.under, nb),
      row = Array.from({ length: sides }, (_, j) => m.v(add(at(1, (j / sides) * TAU), nn, -0.003), tone(C.under, 1.08), nb));
    for (let j = 0; j < sides; j++) m.tri(far, row[j], row[(j + 1) % sides]);
    seen(0.05, i * 0.37);
  }
}

/** The small upright crest: bare shafts, each with a tuft at its end. */
const crest = (k: Bird, c: V3, tip: V3, q: number) => each([3, 5, 9][k.detail], (t) => {
  const a = lerp(150, 78, t) * DEG, l = 0.062 * q * (0.85 + 0.15 * Math.sin(Math.PI * t)),
    r = k.H(lerp(-0.012, 0.008, t) * q, 0.024 * q, 0.002), e = k.H((lerp(-0.012, 0.008, t) + Math.cos(a) * l) * q, 0.024 * q + Math.sin(a) * l, 0.006 * (t - 0.5));
  k.rod([r, mix(r, e, 0.7), mix(r, e, 0.88), e], [0.0022 * q, 0.0022 * q, 0.0085 * q, 0.003 * q], (i) => (i < 2 ? c : tip), 0, 3);
});

function bird(cock: boolean, T: Train): Wader {
  const q = cock ? 1 : 0.86,
    // at its dance: the breast forward and up, the wings let down at its sides
    f = smooth(0.1, 0.8, T.up),
    [breast, belly, back, neck, wing] = cock ? [C.blue, C.deep, C.back, C.blue, C.bar] : [hex("#8b7f6c"), hex("#a99f8d"), hex("#6a5c4b"), hex("#4f6350"), hex("#5f5141")],
    S = (r: [number, number, number, number, number, V3][]): Slice[] => r.map(([x, y, w, u, d, c]) => [x * q, y * q, w * q, u * q, d * q, c]);
  return {
    body: S([
      [-0.235, 0.09, 0.014, 0.02, 0.02, back],
      [-0.17, 0.085, 0.066, 0.058, 0.06, back],
      [-0.06, 0.07, 0.098, 0.086, 0.1, mix(back, belly, 0.35)],
      [0.05, 0.075, 0.106, 0.092, 0.114, belly],
      [0.14, 0.095, 0.088, 0.085, 0.1, breast],
      [0.2, 0.118, 0.056, 0.06, 0.068, breast],
      [0.225, 0.128, 0.02, 0.024, 0.026, breast],
    ]),
    wing: S([
      [-0.27 + 0.1 * f, 0.05 - 0.19 * f, 0.006, 0.012, 0.014, cock ? C.rust : wing],
      [-0.2 + 0.07 * f, 0.06 - 0.12 * f, 0.016, 0.03, 0.034, cock ? C.rust : wing],
      [-0.09, 0.075 - 0.03 * f, 0.026, 0.06, 0.064, mix(wing, C.dark, cock ? 0.35 : 0.1)],
      [0.03, 0.09, 0.03, 0.066, 0.07, wing],
      [0.12, 0.105, 0.024, 0.046, 0.052, mix(wing, breast, 0.3)],
      [0.165, 0.112, 0.01, 0.018, 0.02, breast],
    ]),
    out: 0.086 * q,
    hip: 0.35 * q,
    side: 0.05 * q,
    leg: [0.175 * q, 0.195 * q],
    thin: [0.046 * q, 0.015 * q, 0.0105 * q, 0.012 * q],
    toe: 0.085 * q,
    legs: C.leg,
    neck: {
      at: [0.17 * q, 0.13 * q],
      long: 0.36 * q,
      w: (s) => q * (lerp(0.062, 0.025, smooth(0, 0.7, s)) + 0.003 * smooth(0.8, 1, s)),
      col: (s, up) => tone(cock ? mix(C.blue, C.sheen, 0.55 * smooth(0.25, 0.75, up) * smooth(1, 0.5, s) + 0.18 * Math.sin(s * 9)) : mix(mix(breast, neck, smooth(0, 0.35, s)), C.white, 0.7 * smooth(0.75, 0.95, s) * smooth(0.2, -0.6, up)), 1 - 0.1 * smooth(0.2, -0.8, up)),
    },
    head: S([
      [-0.03, 0, 0.012, 0.014, 0.014, cock ? C.blue : hex("#6d5a45")],
      [0, 0.004, 0.027, 0.029, 0.028, cock ? C.blue : hex("#6d5a45")],
      [0.026, 0.002, 0.024, 0.023, 0.025, cock ? C.blue : hex("#77654e")],
      [0.045, -0.003, 0.012, 0.012, 0.013, hex("#84796a")],
      [0.078, -0.013, 0.002, 0.003, 0.003, hex("#5f564b")],
    ]),
    walk: T.up > 0.5 ? { stride: 0.17, lift: 0.035, seconds: 1.05 } : { stride: 0.42 * q, lift: 0.065, seconds: 1.05 },
    run: { stride: 0.82 * q, lift: 0.11, seconds: 0.42 },
    hold: {
      walk: T.up > 0.5 ? { neck: [96, 116, 104, 60, 6], bill: -12, tilt: 16 } : { neck: [50, 82, 88, 74, 24], bill: -10, tilt: 5 },
      run: { neck: [24, 40, 46, 36, 6], bill: -4, tilt: -6 },
      look: { neck: [lerp(66, 98, f), lerp(88, 116, f), lerp(92, 104, f), lerp(82, 58, f), lerp(30, 6, f)] as [number, number, number, number, number], bill: lerp(0, -12, f), tilt: lerp(9, 16, f) },
      feed: { neck: [8, -16, -34, -42, -48], bill: -52, tilt: -12 },
      strike: { neck: [-22, -52, -66, -70, -70], bill: -74, tilt: -20 },
    },
    pecks: 2,
    sweep: 12,
    more(k) {
      const size = [2, 1.35, 1][k.detail];
      crest(k, cock ? C.deep : hex("#5d5040"), cock ? C.sheen : hex("#5b6a4c"), q);
      if (cock)
        // the bare white above and below the eye
        for (const s of [1, -1]) for (const [y, l] of [[0.012, 0.03], [-0.011, 0.036]]) k.rod([k.H(0.034, y * 0.7, 0.02 * s), k.H(0.016, y, 0.026 * s), k.H(0.034 - l, y * 1.1, 0.02 * s)], [0.003, 0.006, 0.0035], C.white, 0, 3);
      // scales over the back, bars along the wing
      for (const s of [1, -1])
        each([4, 12, 30][k.detail], (t, i) => {
          const x = lerp(0.1, -0.15, t), up = 0.075 - 0.13 * h1(i + 2), c = cock ? (up > 0.045 ? mix(C.back, C.gold, h1(i + 8)) : i % 5 < 3 ? C.dark : C.bar) : mix(wing, hex("#8a7a64"), h1(i + 8));
          k.lock(k.B(x * q, (0.082 + up) * q, s * (0.112 - 0.32 * Math.abs(up) - 0.12 * Math.max(0, -x - 0.05)) * q), sub(k.B(-1, -0.12 - 0.7 * f * smooth(0.02, -0.1, up) + 0.2 * smooth(0, -0.13, x), 0.05 * s), k.B(0, 0, 0)), (0.055 + 0.025 * k.R()) * q, 0.014 * size * q, tone(c, 0.88 + 0.24 * k.R()), 0.003, 0.15);
        });
      if (cock) train(k, T);
      else
        // her tail: short, a little rounded, held level
        each([3, 5, 9][k.detail], (t, i) => {
          const a = lerp(-15, 15, t) * DEG, r = k.B(-0.16, 0.085 - 0.012 * Math.abs(t - 0.5), 0.03 * (t - 0.5)), l = 0.3 - 0.05 * Math.abs(t - 0.5);
          k.rod([r, k.B(-0.16 - l * 0.6, 0.075, Math.sin(a) * l * 0.6), k.B(-0.16 - l, 0.06, Math.sin(a) * l)], [0.02, 0.022 * Math.min(1.5, size), 0.012], (j) => tone(hex("#5d4f3f"), 0.85 + 0.12 * j + 0.08 * (i % 2)), 0.015, 3);
        });
    },
  };
}

const DOWN: Train = { up: 0, shiver: -1, swing: 0, walk: 0 },
  pose = {
    peacock: (clip: ClipName, u: number, detail: number) => wade(bird(true, clip === "walk" || clip === "run" ? { ...DOWN, swing: clip === "walk" ? 0.05 : 0.09, walk: u } : DOWN), clip, u, detail),
    "peacock-dance": (clip: ClipName, u: number, detail: number): Posed =>
      clip === "run" ? pose.peacock("run", u, detail)
      : clip === "raise" ? wade(bird(true, { ...DOWN, up: u }), "raise", 1, detail)
      : clip === "walk" ? wade(bird(true, { ...DOWN, up: 1, shiver: u }), "walk", u, detail)
      : wade(bird(true, { ...DOWN, up: 1, shiver: u }), "raise", 1, detail),
    peahen: (clip: ClipName, u: number, detail: number) => wade(bird(false, DOWN), clip, u, detail),
  } as Record<string, (clip: ClipName, u: number, detail: number) => Posed>,
  budgets: Record<string, number[]> = { peacock: [1650, 4300, 11500], "peacock-dance": [1650, 4300, 11500], peahen: [720, 1500, 3700] };
export const PEAFOWL = Object.fromEntries(
  Object.entries(pose).map(([name, p]) => {
    const b = bird(name !== "peahen", name === "peacock-dance" ? { ...DOWN, up: 1 } : DOWN),
      ends = (P: ArrayLike<number>, k: number) => { let [l, h] = [9, -9]; for (let i = k; i < P.length; i += 3) (l = Math.min(l, P[i])), (h = Math.max(h, P[i])); return [l, h]; },
      [rear, front] = ends(p("walk", 0, 0).mesh.positions, 0);
    return [name, { walk: b.walk, run: b.run, front, rear, middle: b.hip + clamp(b.body[3][1]), head: front - 0.1, top: ends(p("raise", 1, 0).mesh.positions, 1)[1], budget: budgets[name], pose: p }];
  }),
);
