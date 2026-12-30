// Wild horses, 1.48 m at the shoulder, in four coats, each a kind of its own so that a herd can be mixed: bay, grey, dun, black.
// Built as the painted land's other animals are (beast-kit.ts). Their hair streams when they run: `flow` says how far along a lock a point is.
import { clamp, dot, hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, type Build, type Kit, type Slice } from "./beast-kit";

interface Coat {
  coat: V3;
  under: V3;
  /** Its legs from the knee down, its mane and tail, its nose. */
  low: V3;
  hair: V3;
  nose: V3;
  /** The head's own colour, if it is another. */
  head?: V3;
  mark?: Build["mark"];
  nape?: Build["nape"];
  limb?: Build["limb"];
}
const HOOF = hex("#2c2725"),
  /** Darker over the back, and where the shoulder and the haunch turn away. */
  worn = (dark: V3, k: number) => (x: number, up: number, own: V3) => mix(own, dark, k * (0.75 * smooth(0.45, 0.98, up) + 0.3 * smooth(0.22, 0.02, Math.abs(x + 0.36)) * smooth(-0.7, 0, up)));

const TRUNK: Slice[] = [
    [-0.94, 1.17, 0.05, 0.07, 0.09],
    [-0.88, 1.165, 0.165, 0.165, 0.2],
    [-0.7, 1.175, 0.262, 0.232, 0.275],
    [-0.4, 1.165, 0.24, 0.2, 0.265],
    [-0.06, 1.135, 0.25, 0.215, 0.31],
    [0.24, 1.135, 0.245, 0.255, 0.34],
    [0.45, 1.15, 0.225, 0.272, 0.335],
    [0.58, 1.145, 0.178, 0.23, 0.295],
    [0.67, 1.12, 0.115, 0.15, 0.205],
    [0.715, 1.1, 0.04, 0.06, 0.085],
  ],
  NECK: Slice[] = [[-0.14, 0, 0.13, 0.13, 0.25], [0.2, 0, 0.125, 0.188, 0.235], [0.5, 0, 0.096, 0.162, 0.175], [0.8, 0, 0.073, 0.124, 0.128], [1, 0, 0.063, 0.102, 0.1]],
  /** Of a table of slices, the sizes at x: middle, half width, up, down. */
  at = (T: Slice[], x: number) => {
    const i = Math.max(0, Math.min(T.length - 2, T.findIndex((r) => r[0] > x) - 1)),
      t = clamp((x - T[i][0]) / (T[i + 1][0] - T[i][0]));
    return [1, 2, 3, 4].map((c) => lerp(T[i][c] as number, T[i + 1][c] as number, t));
  };

/** Hair from along its neck: it lies over the crest and down the neck when it stands, and streams when it runs. And its tail, from the dock. */
function hair(k: Kit, C: Coat) {
  const run = smooth(0.25, 0.6, k.pose.tail),
    // (a pose's own way, for hair that rises and falls with the stride)
    lift = run * (k.pose.tail - 0.75),
    n = [2, 3, 4][k.detail],
    of = (a: number) => tone(mix(C.hair, C.coat, 0.14 * a), 0.82 + 0.42 * k.R()),
    strand = (p: (t: number) => V3, thick: number, c: V3, swing: number) =>
      k.rod(Array.from({ length: n + 1 }, (_, i) => p(i / n)), Array.from({ length: n + 1 }, (_, i) => thick * (0.75 + 0.5 * Math.sin((Math.PI * i) / n)) * (1 - 0.93 * (i / n) ** 2)), (i) => tone(c, 0.86 + (0.3 * i) / n), swing, 3),
    /** A strand that hangs from `root`, falling over the neck and the shoulder it lies against. */
    drape = (root: V3, s0: number, side: number, long: number) => {
      const out: V3[] = [root];
      let q = root,
        s = s0;
      for (let i = 1; i <= 10; i++) {
        q = add(q, [0, -1, side * (i < 4 ? 0.9 : 0.12)], long / 10 / (i < 4 ? 1.35 : 1));
        // out of the neck
        const o = k.N(s, 0),
          ax = norm(sub(k.N(s + 0.05, 0), o)),
          up = norm(sub(k.N(s, 0.1), o)),
          r = sub(q, o);
        s = clamp(s + dot(r, ax) / 0.74, -0.14, 1);
        const c = k.N(s, 0),
          [, w, u, d] = at(NECK, s),
          v = dot(sub(q, c), up),
          h = v > 0 ? u : d,
          z = q[2] - c[2],
          m = Math.hypot(v / (h + 0.014), z / (w + 0.014));
        if (m < 1) q = add(add(add(c, ax, dot(sub(q, c), ax)), up, v / m), [0, 0, 1], z / m);
        // and out of the shoulder
        if (q[0] < 0.68) {
          const [y, tw, tu, td] = at(TRUNK, q[0]),
            e = (q[1] - y) / (q[1] > y ? tu : td);
          if (Math.abs(e) < 1) q = [q[0], q[1], side * Math.max(side * q[2], tw * Math.sqrt(1 - e * e) + 0.014)];
        }
        out.push(q);
      }
      return (t: number): V3 => { const j = Math.min(9, Math.floor(t * 10)); return mix(out[j], out[j + 1], t * 10 - j); };
    };
  each([13, 32, 72][k.detail], (t, i) => {
    const s = lerp(-0.1, 0.96, t),
      // most of it to one side, some over to the other
      side = i % 4 === 2 ? -1 : 1,
      root = k.N(s, at(NECK, clamp(s, -0.14, 1))[2] + 0.002, -0.01 * side),
      long = (0.25 + 0.2 * Math.sin(Math.PI * clamp(s * 0.85 + 0.12))) * (0.8 + 0.4 * k.R()) * (side < 0 ? 0.42 : 1), // (long, the few on that side would be bars)
      [e, f, c] = [k.R(), k.R(), of(k.R())],
      rest = drape(root, s, side, long),
      blown = (q: number): V3 => add(root, [-1, 0.32 + 0.4 * e + 2.2 * lift - (0.5 + 0.3 * f) * q, (0.4 * f - 0.08) * side], long * (side < 0 ? 2.4 : 1.2) * q);
    strand((q) => mix(rest(q), blown(q), run), [0.052, 0.036, 0.024][k.detail], c, 0.13);
  });
  // the forelock, between the ears and down the brow
  each([2, 5, 11][k.detail], (t) => {
    const z = t - 0.5,
      long = 0.17 + 0.09 * k.R(),
      root = k.H(-0.03, 0.098, 0.05 * z);
    strand((q) => mix(k.H(-0.03 + long * q, lerp(0.102, 0.086, q), 0.05 * z * (1 + 1.6 * q)), add(root, [-1, 0.6 + lift - 0.5 * q, 0.5 * z], long * q), run), [0.036, 0.024, 0.016][k.detail], of(0.4), 0.06);
  });
  // the tail: a short dock, and hair from all of it
  const dock = (s: number): V3 => add(k.B(-0.88 - lerp(0.1, 0.16, run) * s, 1.275 - lerp(0.17, 0, run) * s * s), [0, 1, 0], 0.03 * s * run),
    sway = (1 - run) * k.pose.tail;
  k.rod([dock(-0.3), dock(0.3), dock(1)], [0.045, 0.042, 0.028], tone(C.hair, 0.9));
  each([9, 22, 50][k.detail], (_t, i) => {
    const s = 0.05 + 0.95 * ((i * 0.618) % 1),
      z = 2 * (k.R() - 0.5),
      [e, f] = [k.R(), k.R()],
      long = (0.62 + 0.24 * e) * (1 - 0.14 * s),
      root = add(dock(s), [0, 0, 1], 0.026 * z);
    strand(
      (q) => {
        const full = Math.sin(Math.PI * Math.min(1, q * 0.75 + 0.12));
        return mix(add(root, [-(0.03 + 0.09 * f) * (1 - (1 - q) ** 2), -long * q, 0.075 * z * full + sway * 1.5 * long * q * q]), add(root, [-1, 0.2 + 0.18 * e + 1.8 * lift - (0.42 + 0.3 * f) * q, 0.2 * z * (0.5 + q)], long * 1.12 * q), run);
      },
      [0.06, 0.042, 0.028][k.detail],
      of(k.R()),
      0.3,
    );
  });
}

const horse = (C: Coat): Build => ({
  coat: C.coat,
  under: C.under,
  trunk: TRUNK,
  mark: C.mark,
  nape: C.nape,
  limb: C.limb,
  fine: [1, 2, 4],
  hind: { at: [-0.67, 1.13], z: 0.14, len: [0.35, 0.405, 0.345, 0.14], r: [[0.118, 0.225], [0.088, 0.122], [0.045, 0.068], [0.032, 0.041], [0.042, 0.05], [0.053, 0.064]], low: C.low, hoof: HOOF },
  fore: { at: [0.44, 0.985], z: 0.125, len: [0.272, 0.385, 0.262, 0.13], r: [[0.098, 0.17], [0.076, 0.1], [0.045, 0.052], [0.031, 0.038], [0.041, 0.048], [0.052, 0.062]], low: C.low, hoof: HOOF },
  neck: { at: [0.5, 1.285], long: 0.74, lie: 36, r: NECK },
  head: [
    [-0.08, 0, 0.045, 0.068, 0.07, C.head],
    [0, 0, 0.079, 0.1, 0.12, C.head],
    [0.12, 0, 0.092, 0.09, 0.156, C.head],
    [0.26, 0, 0.071, 0.077, 0.108, C.head],
    [0.4, 0, 0.056, 0.063, 0.075, mix(C.head ?? C.coat, C.nose, 0.45)],
    [0.5, 0, 0.06, 0.058, 0.07, C.nose],
    [0.555, -0.006, 0.036, 0.032, 0.042, C.nose],
  ],
  carry: { walk: [32, -38], run: [24, -24], look: [56, -32], graze: -72, stoop: 5 },
  walk: { stride: 1.36, lift: 0.1, seconds: 1.3 },
  run: { stride: 4.1, lift: 0.36, seconds: 0.5, rock: 5.5, rise: 0.09, bow: 7 },
  more(k) {
    ears(k, -0.03, 0.082, 0.045, 0.135, 0.03, mix(C.head ?? C.coat, C.hair, 0.4), -0.34);
    hair(k, C);
  },
});

const BAY = { coat: hex("#513f38"), dark: hex("#30282a"), black: hex("#1f1d20") },
  GREY = { coat: hex("#7d828b"), dark: hex("#474b55"), hair: hex("#555a65") },
  DUN = { coat: hex("#7b715f"), dark: hex("#4b423b"), black: hex("#252225") },
  BLACK = { coat: hex("#25272d"), rust: hex("#33302f"), hair: hex("#191b20") };
export const HORSES: Record<string, Build> = {
  "horse-bay": horse({ coat: BAY.coat, under: tone(BAY.coat, 1.12), low: BAY.black, hair: BAY.black, nose: hex("#2c2523"), mark: worn(BAY.dark, 0.6), limb: (t, own) => mix(own, BAY.black, smooth(0.52, 0.66, t) * (t < 0.93 ? 1 : 0)) }),
  // a grey: dark in its legs yet, pale in its face
  "horse-grey": horse({ coat: GREY.coat, under: tone(GREY.coat, 1.08), low: GREY.dark, hair: GREY.hair, nose: hex("#4a4a4e"), head: tone(GREY.coat, 1.06), mark: (x, up, own) => mix(own, GREY.dark, 0.5 * Math.max(smooth(-0.35, -0.8, x) * smooth(-0.8, 0.2, up), 0.6 * smooth(0.3, 0.6, x) * smooth(0.2, -0.6, up))), limb: (t, own) => mix(own, GREY.dark, 0.7 * smooth(0.28, 0.6, t) * (t < 0.93 ? 1 : 0)) }),
  // a dun: a dark line down its back, dark legs with a few faint bars over the knee, dark in the face
  "horse-dun": horse({ coat: DUN.coat, under: tone(DUN.coat, 1.16), low: DUN.black, hair: DUN.black, nose: hex("#2f2927"), head: mix(DUN.coat, DUN.dark, 0.38), mark: (_x, up, own) => mix(own, DUN.dark, Math.max(0.3 * smooth(0.5, 0.9, up), smooth(0.965, 0.995, up))), limb: (t, own) => mix(own, DUN.black, t < 0.93 ? Math.max(smooth(0.58, 0.7, t), 0.35 * smooth(0.3, 0.8, Math.sin(t * 74)) * smooth(0.36, 0.44, t)) : 0) }),
  "horse-black": horse({ coat: BLACK.coat, under: BLACK.rust, low: tone(BLACK.hair, 1.05), hair: BLACK.hair, nose: BLACK.rust, mark: (x, up, own) => mix(own, BLACK.rust, 0.6 * smooth(0.3, 0, Math.abs(x + 0.4)) * smooth(0.3, -0.5, up)) }),
};
