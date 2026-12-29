// The painted land's great birds: vulture, eagle, ostrich. Made as the waders are (painted-waders.ts), which also draws the first two in the air.
import { hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { each } from "./beast-kit";
import type { Wader } from "./painted-waders";

const h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };
type K = Parameters<Wader["more"]>[0];
/** Feathers in rows over the folded wings and the back. */
const feathers = (k: K, o: { x: [number, number]; y: (x: number) => number; z: number; tall: number; long: number; a: V3; b: V3; n: number }) => {
  const size = [2, 1.4, 1][k.detail];
  for (const s of [1, -1])
    each([3, 7, o.n][k.detail], (_t, i) => {
      const x = lerp(o.x[0], o.x[1], (i * 0.618) % 1),
        up = o.tall * (0.5 - h1(i + 2));
      k.lock(k.B(x, o.y(x) + up, s * o.z * Math.sqrt(1 - (0.8 * up / o.tall) ** 2)), sub(k.B(-1, -0.16, 0.05 * s), k.B(0, 0, 0)), o.long * (0.8 + 0.4 * k.R()), o.long * 0.17 * size, tone(mix(o.a, o.b, h1(i + 9)), 0.9 + 0.22 * k.R()), 0.004);
    });
};

// ---- The vulture, 0.8 m as it stands, 2.3 m from wing to wing: hunched, brown, a pale ruff, a bare thin neck, a heavy hooked bill.
const VU = { coat: hex("#7a6652"), light: hex("#9c8566"), dark: hex("#352d28"), ruff: hex("#c0b39b"), skin: hex("#8b7d77"), bill: hex("#4b443f"), leg: hex("#5a5450") };
const VULTURE: Wader = {
  body: [
    [-0.33, -0.03, 0.03, 0.025, 0.025, VU.coat],
    [-0.25, 0.01, 0.085, 0.055, 0.065, VU.coat],
    [-0.1, 0.06, 0.13, 0.11, 0.12, VU.coat],
    [0.06, 0.09, 0.142, 0.13, 0.14, VU.coat],
    [0.2, 0.12, 0.122, 0.12, 0.125, VU.light],
    [0.29, 0.145, 0.075, 0.08, 0.085, VU.light],
    [0.33, 0.155, 0.03, 0.03, 0.03, VU.ruff],
  ],
  wing: [
    [-0.47, -0.1, 0.012, 0.02, 0.02, VU.dark],
    [-0.33, -0.04, 0.03, 0.065, 0.07, VU.dark],
    [-0.14, 0.04, 0.045, 0.12, 0.13, VU.coat],
    [0.05, 0.085, 0.05, 0.14, 0.145, VU.light],
    [0.19, 0.12, 0.045, 0.105, 0.11, VU.light],
    [0.27, 0.14, 0.018, 0.035, 0.035, VU.light],
  ],
  out: 0.115,
  hip: 0.29,
  side: 0.075,
  leg: [0.165, 0.165],
  thin: [0.052, 0.022, 0.016, 0.018],
  toe: 0.09,
  legs: VU.leg,
  neck: { at: [0.27, 0.16], long: 0.32, w: (s) => lerp(0.07, 0.03, smooth(0, 0.35, s)), col: (s) => mix(VU.ruff, VU.skin, smooth(0.12, 0.3, s)) },
  head: [
    [-0.045, 0, 0.018, 0.02, 0.02, VU.skin],
    [0, 0.006, 0.037, 0.036, 0.037, VU.skin],
    [0.045, 0.003, 0.034, 0.031, 0.034, VU.skin],
    [0.08, -0.002, 0.021, 0.022, 0.026, VU.bill],
    [0.115, -0.012, 0.016, 0.02, 0.022, VU.bill],
    [0.137, -0.034, 0.008, 0.015, 0.014, VU.bill],
  ],
  walk: { stride: 0.42, lift: 0.07, seconds: 0.85 },
  // (it does not run: it goes in great hops)
  run: { stride: 0.8, lift: 0.14, seconds: 0.5 },
  hold: {
    walk: { neck: [20, 60, 48, 6, -10], bill: -20, tilt: 24 },
    run: { neck: [12, 40, 34, 8, -6], bill: -12, tilt: 14 },
    look: { neck: [34, 86, 82, 34, 4], bill: -14, tilt: 33 },
    // at a carcass: bent far down, tearing
    feed: { neck: [-22, -36, -40, -50, -58], bill: -66, tilt: -8 },
    strike: { neck: [-14, -20, -18, -28, -44], bill: -40, tilt: 0 },
  },
  sweep: 7,
  pecks: 3,
  fan: { at: [-0.29, -0.02], long: 0.24, shut: 11, open: 38, col: [VU.coat, VU.dark] },
  open: { span: 1.12, chord: 0.46, at: [0.12, 0.14, 0.07], top: [VU.light, VU.dark], under: [VU.ruff, mix(VU.dark, VU.coat, 0.45)] },
  more(k) {
    if (k.shut) feathers(k, { x: [0.2, -0.28], y: (x) => 0.07 + 0.28 * x, z: 0.155, tall: 0.17, long: 0.13, a: VU.coat, b: VU.light, n: 12 });
    each([4, 10, 26][k.detail], (_t, i) => {
      const a = i * 2.4;
      k.lock(k.N(0.02 + 0.1 * h1(i), 0.055 * Math.sin(a), 0.055 * Math.cos(a)), sub(k.N(-0.35, 0.11 * Math.sin(a), 0.11 * Math.cos(a)), k.N(0, 0)), 0.09 + 0.03 * k.R(), [0.042, 0.03, 0.02][k.detail], tone(VU.ruff, 0.85 + 0.3 * k.R()), 0.01);
    });
  },
};

// ---- The eagle, 0.85 m, upright, 2.2 m from wing to wing: near black brown, gold at its nape, feathered to the feet, a yellow hooked bill.
const EA = { coat: hex("#4d3d31"), light: hex("#6b543f"), dark: hex("#2b2420"), gold: hex("#8c6b42"), bill: hex("#b8923f"), hook: hex("#35302d") };
const EAGLE: Wader = {
  ...VULTURE,
  body: VULTURE.body.map(([x, y, w, a, b], i) => [x, y, w * 0.94, a * 0.96, b, i > 4 ? EA.light : EA.coat]),
  wing: VULTURE.wing.map(([x, y, w, a, b], i) => [x, y, w, a, b, i < 2 ? EA.dark : i < 3 ? EA.coat : EA.light]),
  out: 0.105,
  leg: [0.16, 0.17],
  thin: [0.056, 0.036, 0.024, 0.02],
  toe: 0.095,
  legs: mix(EA.light, EA.bill, 0.35),
  neck: { at: [0.26, 0.15], long: 0.17, w: (s) => lerp(0.095, 0.05, s), col: (s, up) => mix(EA.coat, EA.gold, smooth(0.1, 0.6, s) * smooth(-0.6, 0.3, up)) },
  head: [
    [-0.05, 0, 0.028, 0.03, 0.032, EA.gold],
    [0, 0.004, 0.044, 0.038, 0.042, EA.gold],
    [0.045, 0.003, 0.038, 0.031, 0.036, mix(EA.coat, EA.gold, 0.4)],
    [0.075, 0, 0.022, 0.023, 0.026, EA.bill],
    [0.1, -0.008, 0.015, 0.018, 0.021, EA.bill],
    [0.119, -0.03, 0.006, 0.013, 0.013, EA.hook],
  ],
  walk: { stride: 0.36, lift: 0.07, seconds: 0.9 },
  run: { stride: 0.7, lift: 0.14, seconds: 0.5 },
  hold: {
    walk: { neck: [40, 56, 50, 30, 10], bill: -10, tilt: 34 },
    run: { neck: [26, 40, 34, 16, 4], bill: -8, tilt: 18 },
    look: { neck: [64, 84, 82, 60, 30], bill: -8, tilt: 42 },
    feed: { neck: [-20, -44, -60, -70, -76], bill: -84, tilt: 4 },
    strike: { neck: [0, -20, -36, -50, -60], bill: -52, tilt: 14 },
  },
  sweep: 6,
  pecks: 2,
  fan: { at: [-0.29, -0.02], long: 0.32, shut: 9, open: 34, col: [mix(EA.light, EA.gold, 0.25), EA.dark] },
  open: { span: 1.08, chord: 0.42, at: [0.12, 0.13, 0.065], top: [EA.light, EA.dark], under: [EA.light, mix(EA.dark, EA.light, 0.4)] },
  more(k) {
    if (k.shut) feathers(k, { x: [0.18, -0.28], y: (x) => 0.07 + 0.28 * x, z: 0.145, tall: 0.17, long: 0.13, a: EA.coat, b: EA.light, n: 12 });
    each([3, 9, 20][k.detail], (_t, i) => {
      const a = 0.3 + 2.5 * h1(i + 6);
      const s = lerp(0.15, 0.95, h1(i)), w = lerp(0.085, 0.048, s), root = k.N(s, w * Math.sin(a), w * Math.cos(a));
      k.lock(root, sub(k.N(s - 0.5, 1.25 * w * Math.sin(a), 1.25 * w * Math.cos(a)), root), 0.07, [0.036, 0.026, 0.017][k.detail], tone(mix(EA.gold, EA.coat, 0.5 * h1(i + 3)), 0.9 + 0.25 * k.R()), 0.01);
    });
  },
};

// ---- The ostrich, 2.4 m: a great dark ball of plumes on bare legs, white at wing and tail, a long bare neck; the hen grey brown.
const OS = { black: hex("#2c2826"), hen: hex("#6f6357"), white: hex("#cfc8ba"), skin: hex("#a08a7a"), bill: hex("#8a7a62"), tail: hex("#8f7a62") };
const ostrich = (cock: boolean): Wader => {
  const c = cock ? OS.black : OS.hen,
    w = cock ? OS.white : mix(OS.hen, OS.white, 0.4);
  return {
    body: [
      [-0.52, 0.16, 0.05, 0.05, 0.05, c],
      [-0.43, 0.15, 0.17, 0.15, 0.16, c],
      [-0.22, 0.14, 0.25, 0.23, 0.23, c],
      [0.04, 0.14, 0.27, 0.24, 0.25, c],
      [0.28, 0.16, 0.22, 0.2, 0.22, c],
      [0.44, 0.2, 0.13, 0.13, 0.15, c],
      [0.52, 0.23, 0.05, 0.05, 0.06, c],
    ],
    wing: [
      [-0.46, 0.04, 0.02, 0.05, 0.05, w],
      [-0.36, 0.08, 0.045, 0.12, 0.13, w],
      [-0.16, 0.13, 0.06, 0.18, 0.18, c],
      [0.06, 0.16, 0.06, 0.19, 0.18, c],
      [0.24, 0.18, 0.045, 0.13, 0.13, c],
      [0.34, 0.19, 0.015, 0.04, 0.04, c],
    ],
    out: 0.23,
    hip: 1.05,
    side: 0.12,
    leg: [0.53, 0.58],
    thin: [0.125, 0.048, 0.034, 0.036],
    toe: 0.17,
    legs: OS.skin,
    neck: { at: [0.44, 0.24], long: 0.98, w: (s) => lerp(0.085, 0.036, smooth(0, 0.3, s)), col: (s) => mix(mix(c, w, 0.6 * smooth(0.02, 0.08, s)), OS.skin, smooth(0.12, 0.24, s)) },
    head: [
      [-0.05, 0, 0.025, 0.028, 0.028, OS.skin],
      [0, 0.008, 0.047, 0.046, 0.044, OS.skin],
      [0.055, 0.004, 0.044, 0.036, 0.04, OS.skin],
      [0.1, -0.004, 0.036, 0.02, 0.024, OS.bill],
      [0.155, -0.012, 0.026, 0.012, 0.015, OS.bill],
      [0.172, -0.013, 0.012, 0.007, 0.008, OS.bill],
    ],
    walk: { stride: 1.45, lift: 0.22, seconds: 1.15 },
    run: { stride: 2.35, lift: 0.4, seconds: 0.42 },
    hold: {
      walk: { neck: [44, 84, 94, 86, 40], bill: -8, tilt: 4 },
      run: { neck: [34, 66, 80, 76, 36], bill: -4, tilt: -3 },
      look: { neck: [54, 90, 94, 88, 40], bill: 0, tilt: 8 },
      feed: { neck: [-22, -66, -84, -86, -76], bill: -78, tilt: -9 },
    },
    sweep: 16,
    more(k) {
      feathers(k, { x: [0.3, -0.4], y: (x) => 0.13 + 0.1 * x, z: 0.27, tall: 0.36, long: 0.2, a: c, b: tone(c, 1.35), n: 18 });
      // the white plumes: a bunch at the wing's end and one at the tail
      for (const s of [1, -1]) each([3, 5, 12][k.detail], (_t, i) => k.lock(k.B(-0.3 - 0.08 * h1(i), 0.1 - 0.16 * h1(i + 3), 0.24 * s), sub(k.B(-1, -0.65, 0.3 * s * (h1(i + 5) - 0.3)), k.B(0, 0, 0)), 0.2 + 0.06 * k.R(), [0.085, 0.058, 0.038][k.detail], tone(w, 0.85 + 0.2 * k.R()), 0.06, 0.3));
      each([3, 7, 14][k.detail], (t, i) => k.lock(k.B(-0.46, 0.17 + 0.05 * h1(i), 0.16 * (t - 0.5)), sub(k.B(-1, 0.25 - 0.9 * h1(i + 2), 0.9 * (t - 0.5)), k.B(0, 0, 0)), 0.24 + 0.07 * k.R(), [0.095, 0.064, 0.042][k.detail], tone(cock ? mix(OS.white, OS.tail, 0.5 * h1(i + 4)) : w, 0.85 + 0.2 * k.R()), 0.07, 0.35));
    },
  };
};
// ---- The great owl, 0.65 m: a barrel with a round head set straight on it, two tufts, barred brown. It sits; it hardly walks.
const OW = { coat: hex("#806a50"), dark: hex("#46382c"), pale: hex("#a8957a"), bill: hex("#2f2a26") };
const OWL: Wader = {
  ...EAGLE,
  body: EAGLE.body.map(([x, y, w, a, b], i) => [x * 0.72, y * 0.74, w * 0.86, a * 0.84, b * 0.84, i > 3 ? OW.pale : OW.coat]),
  wing: EAGLE.wing.map(([x, y, w, a, b], i) => [x * 0.72, y * 0.72, w * 0.8, a * 0.8, b * 0.8, i < 2 ? OW.dark : OW.coat]),
  out: 0.085,
  hip: 0.21,
  side: 0.055,
  leg: [0.11, 0.12],
  thin: [0.05, 0.034, 0.028, 0.02],
  toe: 0.07,
  legs: OW.pale,
  neck: { at: [0.18, 0.11], long: 0.1, w: (s) => lerp(0.098, 0.088, s), col: () => OW.coat },
  head: [
    [-0.09, 0, 0.055, 0.06, 0.06, OW.dark],
    [-0.04, 0.012, 0.102, 0.088, 0.088, OW.coat],
    [0.02, 0.012, 0.108, 0.088, 0.092, OW.coat],
    [0.055, 0.006, 0.09, 0.07, 0.078, OW.pale],
    [0.075, 0, 0.045, 0.036, 0.042, OW.pale],
    [0.09, -0.012, 0.014, 0.016, 0.022, OW.bill],
    [0.098, -0.028, 0.005, 0.008, 0.01, OW.bill],
  ],
  walk: { stride: 0.2, lift: 0.04, seconds: 0.7 },
  run: { stride: 0.4, lift: 0.08, seconds: 0.45 },
  hold: {
    walk: { neck: [60, 74, 78, 70, 40], bill: -6, tilt: 46 },
    run: { neck: [44, 60, 62, 50, 20], bill: -6, tilt: 32 },
    look: { neck: [76, 88, 88, 84, 60], bill: -2, tilt: 62 },
    feed: { neck: [70, 84, 84, 78, 50], bill: -12, tilt: 58 },
    strike: { neck: [66, 80, 80, 70, 40], bill: -22, tilt: 56 },
  },
  // (its head goes far round to either side)
  sweep: 72,
  pecks: 1,
  fan: { at: [-0.2, -0.02], long: 0.16, shut: 10, open: 40, col: [OW.coat, OW.dark] },
  open: undefined,
  more(k) {
    for (const s of [1, -1]) k.rod([k.H(-0.005, 0.082, 0.05 * s), k.H(-0.015, 0.125, 0.066 * s), k.H(-0.03, 0.168, 0.078 * s)], [0.02, 0.016, 0.003], (i) => tone(OW.dark, i ? 1 : 1.2));
    feathers(k, { x: [0.14, -0.2], y: (x) => 0.05 + 0.26 * x, z: 0.118, tall: 0.14, long: 0.09, a: OW.dark, b: OW.pale, n: 14 });
  },
};

// ---- The pelican, 1.3 m tall, 2.7 m from wing to wing: white, heavy, on short legs, its neck in an S, a bill as long as its neck with a yellow bag beneath.
const PE = { white: hex("#c9c4b8"), shade: hex("#aaa598"), dark: hex("#35302e"), bill: hex("#a9925f"), bag: hex("#b58a45"), leg: hex("#a87a55") };
const PELICAN: Wader = {
  body: VULTURE.body.map(([x, y, w, a, b]) => [x * 1.2, y * 1.1, w * 1.2, a * 1.15, b * 1.2, PE.white]),
  wing: VULTURE.wing.map(([x, y, w, a, b], i) => [x * 1.16, y * 1.1 + 0.02, w * 1.2, a * 1.1, b * 1.1, i < 2 ? PE.dark : i < 3 ? PE.shade : PE.white]),
  out: 0.135,
  hip: 0.32,
  side: 0.09,
  leg: [0.18, 0.18],
  thin: [0.062, 0.026, 0.02, 0.022],
  toe: 0.13,
  legs: PE.leg,
  neck: { at: [0.33, 0.17], long: 0.66, w: (s) => lerp(0.08, 0.036, smooth(0, 0.4, s)), col: () => PE.white },
  head: [
    [-0.06, 0, 0.022, 0.024, 0.024, PE.white],
    [0, 0.006, 0.046, 0.044, 0.044, PE.white],
    [0.06, 0.002, 0.038, 0.032, 0.044, mix(PE.white, PE.bill, 0.6)],
    [0.13, -0.004, 0.03, 0.018, 0.062, PE.bag],
    [0.26, -0.01, 0.027, 0.013, 0.05, PE.bag],
    [0.38, -0.014, 0.024, 0.011, 0.02, PE.bill],
    [0.43, -0.02, 0.009, 0.007, 0.012, tone(PE.bill, 0.8)],
  ],
  walk: { stride: 0.42, lift: 0.07, seconds: 0.8 },
  run: { stride: 0.75, lift: 0.12, seconds: 0.5 },
  hold: {
    walk: { neck: [26, 96, 118, 88, 20], bill: -34, tilt: 14 },
    run: { neck: [20, 74, 92, 66, 8], bill: -22, tilt: 8 },
    look: { neck: [30, 92, 112, 92, 26], bill: -26, tilt: 20 },
    feed: { neck: [18, 100, 140, 110, 10], bill: -52, tilt: 12 },
    strike: { neck: [0, 10, -20, -48, -60], bill: -64, tilt: 0 },
  },
  sweep: 10,
  fan: { at: [-0.34, -0.03], long: 0.16, shut: 14, open: 40, col: [PE.white, PE.shade] },
  open: { span: 1.34, chord: 0.46, at: [0.14, 0.15, 0.08], top: [PE.white, PE.dark], under: [PE.white, PE.dark] },
  more(k) {
    if (k.shut) feathers(k, { x: [0.22, -0.3], y: (x) => 0.09 + 0.28 * x, z: 0.185, tall: 0.2, long: 0.16, a: PE.shade, b: PE.white, n: 12 });
    each([2, 5, 10][k.detail], (t, i) => k.lock(k.H(-0.04, 0.02, 0.02 * (t - 0.5)), sub(k.H(-1, -0.5 - 0.5 * h1(i), 0.4 * (t - 0.5)), k.H(0, 0)), 0.08, [0.02, 0.014, 0.01][k.detail], PE.white, 0.02));
  },
};
// ---- The crane, 1.25 m: grey and slender on long black legs, a black neck with a white line down it, a red crown, plumes that hang over its tail.
const CN = { grey: hex("#8d9399"), light: hex("#a9adb0"), dark: hex("#3a3c40"), white: hex("#c4c3be"), red: hex("#8f3b32"), bill: hex("#8b806a"), leg: hex("#34322f") };
const CRANE: Wader = {
  body: [
    [-0.36, 0.06, 0.02, 0.02, 0.02, CN.grey],
    [-0.27, 0.075, 0.066, 0.052, 0.056, CN.grey],
    [-0.1, 0.1, 0.108, 0.095, 0.105, CN.grey],
    [0.06, 0.12, 0.118, 0.1, 0.12, CN.light],
    [0.19, 0.145, 0.09, 0.085, 0.1, CN.light],
    [0.27, 0.17, 0.05, 0.052, 0.058, CN.light],
    [0.305, 0.18, 0.02, 0.022, 0.024, CN.light],
  ],
  wing: [
    [-0.42, 0.03, 0.01, 0.014, 0.014, CN.dark],
    [-0.31, 0.055, 0.026, 0.042, 0.044, CN.dark],
    [-0.13, 0.1, 0.038, 0.084, 0.088, CN.grey],
    [0.04, 0.125, 0.042, 0.096, 0.1, CN.light],
    [0.16, 0.145, 0.036, 0.072, 0.08, CN.light],
    [0.235, 0.155, 0.014, 0.028, 0.03, CN.light],
  ],
  out: 0.088,
  hip: 0.62,
  side: 0.05,
  leg: [0.315, 0.335],
  thin: [0.045, 0.0175, 0.0105, 0.012],
  toe: 0.095,
  legs: CN.leg,
  neck: { at: [0.24, 0.17], long: 0.56, w: (s) => lerp(0.052, 0.025, smooth(0, 0.32, s)), col: (s, up) => mix(mix(CN.light, CN.dark, smooth(0.12, 0.42, s)), CN.white, 0.9 * smooth(-0.05, 0.35, up) * smooth(0.42, 0.6, s)) },
  head: [
    [-0.04, 0, 0.014, 0.016, 0.016, CN.white],
    [0, 0.005, 0.027, 0.028, 0.028, CN.dark],
    [0.035, 0.004, 0.026, 0.024, 0.026, CN.dark],
    [0.065, 0, 0.016, 0.015, 0.016, CN.bill],
    [0.115, -0.003, 0.0105, 0.01, 0.0105, CN.bill],
    [0.165, -0.006, 0.003, 0.003, 0.003, tone(CN.bill, 0.8)],
  ],
  walk: { stride: 0.62, lift: 0.12, seconds: 1.35 },
  run: { stride: 1.05, lift: 0.17, seconds: 0.55 },
  hold: {
    walk: { neck: [40, 84, 96, 80, 20], bill: -8, tilt: 6 },
    run: { neck: [26, 60, 72, 56, 8], bill: -4, tilt: -2 },
    look: { neck: [54, 90, 96, 86, 34], bill: 2, tilt: 16 },
    feed: { neck: [-20, -64, -82, -80, -70], bill: -76, tilt: -14 },
    strike: { neck: [-28, -70, -84, -84, -78], bill: -82, tilt: -17 },
  },
  sweep: 9,
  pecks: 3,
  fan: { at: [-0.31, 0.055], long: 0.16, shut: 10, open: 34, col: [CN.grey, CN.dark] },
  open: { span: 1.05, chord: 0.36, at: [0.13, 0.15, 0.06], top: [CN.light, CN.dark], under: [CN.light, CN.dark] },
  more(k) {
    // the red on its crown, the plumes that fall over the tail
    k.rod([k.H(0.028, 0.02, 0), k.H(0.004, 0.03, 0), k.H(-0.02, 0.018, 0)], [0.009, 0.013, 0.008], CN.red);
    if (k.shut) feathers(k, { x: [0.16, -0.24], y: (x) => 0.12 + 0.16 * x, z: 0.122, tall: 0.12, long: 0.11, a: CN.grey, b: CN.light, n: 10 });
    each([5, 12, 26][k.detail], (t, i) => k.lock(k.B(-0.24 - 0.09 * h1(i), 0.115 - 0.02 * h1(i + 3), 0.13 * (t - 0.5)), sub(k.B(-1, -0.6 - 0.5 * h1(i + 2), 0.7 * (t - 0.5)), k.B(0, 0)), 0.2 + 0.06 * k.R(), [0.042, 0.029, 0.018][k.detail], tone(mix(CN.grey, CN.dark, 0.7 * h1(i + 7)), 0.9 + 0.2 * k.R()), 0.05, 0.45));
  },
};
export const GREAT_BIRDS: Record<string, Wader> = { vulture: VULTURE, eagle: EAGLE, ostrich: ostrich(true), "ostrich-hen": ostrich(false), owl: OWL, pelican: PELICAN, crane: CRANE };
