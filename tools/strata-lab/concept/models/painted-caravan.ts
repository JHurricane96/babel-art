// A caravan: camels under their loads and under their riders. The camel is that of painted-beasts-far.ts in two more coats; what it carries
// goes with its body (beast-kit.ts). From afar it is an outline that everyone knows, so the load is broad, the rider sits high, and between
// the legs there is only air.
import { hex, lerp, mix, tone, type V3 } from "./mesh";
import { each, type Build, type Kit } from "./beast-kit";
import { CM, camel } from "./painted-beasts-far";

const PALE = { coat: hex("#b3a184"), wool: hex("#86705a"), under: hex("#c4b598"), leg: hex("#a8977b"), foot: hex("#6b5d4e"), nose: hex("#93816b") },
  DARK = { coat: hex("#6b543f"), wool: hex("#3f3128"), under: hex("#7f6850"), leg: hex("#604c3a"), foot: hex("#43372f"), nose: hex("#56453a") };
const RED = hex("#a03a2a"),
  INDIGO = hex("#36568a"),
  OCHRE = hex("#c48f3a"),
  CREAM = hex("#ddd0b2"),
  ROPE = hex("#6f5b43"),
  GREEN = hex("#4c7a68"),
  SHADE = hex("#3a2f2a");

/** A cloth laid over its back from one side to the other: from `x0` to `x1`, down to `low` on each side (radians under its middle), a border, a stripe. */
function cloth(k: Kit, x0: number, x1: number, low: number, off: number, [ground, edge, stripe]: V3[]) {
  const rows = [3, 6, 11][k.detail],
    cols = [6, 8, 16][k.detail],
    over = (t: number, x: number): V3 => {
      const a = lerp(-low, Math.PI + low, t);
      return k.on(x, Math.sin(a), Math.cos(a) >= 0 ? 1 : -1, off + 0.02 * Math.abs(Math.sin(x * 13 + t * 5)));
    };
  k.sheet(
    Array.from({ length: rows }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => over(i / cols, lerp(x0, x1, j / (rows - 1))))),
    0.02,
    (o, d) => {
      const e = Math.min(o, 1 - o),
        f = Math.min(d, 1 - d);
      return e < 0.07 || f < 0.08 ? edge : (e > 0.16 && e < 0.25) ? stripe : ground;
    },
  );
  // its tassels
  if (k.detail) for (const s of [0, 1]) each([0, 4, 14][k.detail], (t) => k.lock(over(s, lerp(x0 + 0.03, x1 - 0.03, t)), [0, -1, 0], 0.13, [0, 0.03, 0.02][k.detail], tone(edge, 0.85 + 0.3 * k.R()), 0.06));
}
/** A long bale, bound: from `a` to `b`, so thick; its bands are woven, so they end sharply. */
function bale(k: Kit, a: V3, b: V3, r: number, bands: V3[], sides?: number) {
  const n = bands.length,
    p: V3[] = [k.B(...a)],
    q = [0.04],
    c = [tone(bands[0], 0.7)],
    at = (t: number) => k.B(...mix(a, b, t)),
    fat = (t: number) => r * (1 - 0.5 * Math.abs(2 * t - 1) ** 5) * (1 + 0.04 * Math.sin(t * 17));
  bands.forEach((v, i) => {
    for (const e of [0.004, 0.996]) p.push(at((i + e) / n)), q.push(fat((i + e) / n)), c.push(v);
  });
  p.push(at(1)), q.push(0.04), c.push(tone(bands[n - 1], 0.7));
  k.rod(p, q, (i) => c[i], 0, sides ?? [5, 6, 10][k.detail]);
}
/** A cord round its body or its neck. */
const round = (k: Kit, at: (a: number) => V3, r: number, c: V3, n = [0, 6, 14][k.detail]) => {
  if (n) k.rod(Array.from({ length: n + 1 }, (_, i) => at((i / n) * Math.PI * 2)), Array.from({ length: n + 1 }, () => r), c, 0, 3);
};
/** Collar and halter, with a tassel or two. */
function harness(k: Kit, c: V3, d: V3) {
  round(k, (a) => k.N(0.34, -0.01 + 0.165 * Math.cos(a), 0.125 * Math.sin(a)), 0.026, c);
  round(k, (a) => k.H(0.24, -0.006 + 0.08 * Math.cos(a), 0.075 * Math.sin(a)), 0.012, c);
  round(k, (a) => k.H(-0.02, 0.01 + 0.112 * Math.cos(a), 0.103 * Math.sin(a)), 0.012, c);
  each([1, 3, 7][k.detail], (t) => k.lock(k.N(0.36, -0.15 + 0.05 * Math.abs(2 * t - 1), 0.16 * (t - 0.5)), [0, -1, 0], 0.17, [0.06, 0.035, 0.026][k.detail], t % 0.5 < 0.2 ? c : d, 0.08));
}
const pack = (own: Record<keyof typeof CM, V3>, [a, b, c]: V3[], high: boolean): Build => {
  const base = camel(own, true);
  return {
    ...base,
    more(k) {
      base.more(k);
      cloth(k, -0.66, 0.42, 0.1, 0.03, [a, b, CREAM]);
      // a great bale on each side, not quite level, and the ropes that hold them to one another
      for (const s of [1, -1]) {
        bale(k, [-0.68, 1.4 + 0.03 * s, 0.56 * s], [0.42, 1.45 - 0.02 * s, 0.54 * s], 0.3, s > 0 ? [c, CREAM, b, b, CREAM, a, CREAM, b, b, CREAM, c].slice(0, [5, 7, 11][k.detail]) : [b, a, CREAM, c, CREAM, a, a, CREAM, b].slice(0, [5, 7, 9][k.detail]));
        if (k.detail) for (const x of [-0.42, 0.16]) k.rod([-0.75, -0.2, 0.35, 0.8, 1.2].map((t) => (t > 1 ? k.on(x, 0.97, s, 0.08) : k.B(x, 1.42 + 0.32 * Math.sin(t * 1.9), (0.55 + 0.32 * Math.cos(t * 1.9)) * s))), [0.014, 0.014, 0.014, 0.014, 0.014], ROPE, 0, 3);
      }
      // across its shoulders and its loins: a rolled carpet, a second or a pair of jars
      const roll = (x: number, y: number, long: number, r: number, v: V3, w: V3) => bale(k, [x, y, -long], [x, y + 0.02, long], r, k.detail ? [w, v, w, v, w] : [v, w, v], [4, 5, 7][k.detail]);
      roll(0.34, 1.95, 0.5, 0.115, c, CREAM);
      if (high) {
        roll(-0.52, 1.98, 0.56, 0.14, b, a), roll(-0.44, 2.18, 0.46, 0.1, a, OCHRE);
      } else
        for (const s of [1, -1]) k.rod([1.78, 1.8, 1.92, 2.06, 2.16, 2.2, 2.25].map((y) => k.B(-0.56, y, 0.2 * s)), [0.03, 0.1, 0.17, 0.165, 0.09, 0.055, 0.075], (i) => tone(hex("#a5643f"), i > 4 ? 0.8 : 1), 0, [5, 6, 9][k.detail]);
      harness(k, a, c);
    },
  };
};
/** One who rides: wrapped against the sand from head to foot, a stick across the knee. No face is seen. */
const ridden = (own: Record<keyof typeof CM, V3>, [a, b, c]: V3[], robe: V3, wrap: V3): Build => {
  const base = camel(own, true);
  return {
    ...base,
    more(k) {
      base.more(k);
      cloth(k, -0.62, 0.44, 0.34, 0.03, [a, b, CREAM]);
      const n = [4, 6, 9][k.detail];
      // the saddle: a cushion over the hump, a post before and behind
      k.rod([-0.4, -0.38, -0.1, 0.24, 0.3, 0.31].map((x) => k.B(x, 2.02 + 0.14 * (1 - ((x + 0.05) / 0.45) ** 2), 0)), [0.03, 0.17, 0.2, 0.17, 0.1, 0.02], c, 0, n);
      for (const [x, y] of [[0.34, 2.42], [-0.42, 2.36]]) k.rod([k.B(x * 0.86, 1.98, 0), k.B(x, 2.2, 0), k.B(x * 1.12, y, 0)], [0.05, 0.035, 0.045], ROPE, 0, 4);
      // bags behind the knee
      for (const s of [1, -1]) k.rod([1.86, 1.85, 1.66, 1.42, 1.32, 1.31].map((y) => k.B(-0.34, y, (0.4 + 0.05 * (1.9 - y)) * s)), [0.03, 0.12, 0.17, 0.18, 0.12, 0.02], (i) => (i === 2 ? CREAM : i > 3 ? b : c), 0, n);
      const P = (x: number, y: number, z = 0) => k.B(x - 0.04, 2.14 + y, z);
      // the robe spreads over the saddle; the back is a little bent
      k.rod([P(-0.05, -0.06), P(-0.05, 0), P(-0.04, 0.16), P(-0.02, 0.36), P(0.02, 0.52), P(0.04, 0.6), P(0.05, 0.66)], [0.2, 0.27, 0.235, 0.205, 0.2, 0.14, 0.05], (i) => tone(robe, 0.86 + 0.05 * i), 0, n);
      for (const s of [1, -1]) {
        k.rod([P(0, 0.08, 0.12 * s), P(0.3, 0.12, 0.25 * s), P(0.42, 0.02, 0.29 * s), P(0.44, -0.26, 0.3 * s), P(0.45, -0.34, 0.3 * s)], [0.14, 0.125, 0.115, 0.1, 0.04], (i) => tone(robe, i === 1 ? 1.08 : 0.92), 0, n);
        if (k.detail) k.rod([P(0.44, -0.3, 0.3 * s), P(0.47, -0.42, 0.3 * s), P(0.6, -0.44, 0.31 * s)], [0.05, 0.05, 0.03], SHADE, 0, 4);
        k.rod([P(0.03, 0.5, 0.15 * s), P(0.1, 0.32, 0.27 * s), P(0.24, 0.24, 0.2 * s), P(0.35, 0.24, 0.09 * s)], [0.09, 0.095, 0.085, 0.035], tone(robe, 1.05), 0, [4, 5, 7][k.detail]);
      }
      // the head cloth: wound round, a fold under the chin, its end down the back
      k.rod([P(0.05, 0.6), P(0.06, 0.65), P(0.07, 0.74), P(0.06, 0.83), P(0.05, 0.9), P(0.04, 0.95)], [0.09, 0.125, 0.115, 0.14, 0.12, 0.03], (i) => tone(wrap, [0.8, 0.95, 0.72, 1.05, 1, 0.95][i]), 0, n);
      k.sheet(
        [0, 0.5, 1].map((t) => [-1, 0, 1].map((e) => P(-0.07 - 0.13 * Math.sin(t * 2.2), 0.8 - 0.42 * t, e * (0.1 + 0.03 * t)))),
        0.02,
        () => tone(wrap, 0.94),
        0.12,
      );
      if (k.detail) k.rod([P(0.28, 0.2, 0.12), P(0.6, 0.12, 0.2), P(1.05, 0.02, 0.32)], [0.014, 0.013, 0.01], ROPE, 0, 3);
      harness(k, b, a);
    },
  };
};

export const CARAVAN: Record<string, Build> = {
  "camel-pale": camel(PALE),
  "camel-pack": pack(CM, [RED, INDIGO, OCHRE], true),
  "camel-pack-pale": pack(PALE, [INDIGO, RED, GREEN], false),
  "camel-pack-dark": pack(DARK, [OCHRE, RED, INDIGO], true),
  "camel-rider": ridden(PALE, [RED, OCHRE, INDIGO], INDIGO, CREAM),
  "camel-rider-2": ridden(CM, [INDIGO, CREAM, OCHRE], CREAM, RED),
};

