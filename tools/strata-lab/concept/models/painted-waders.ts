// The painted land's tall birds of the shallows: the flamingo and the heron. They have the same clips as the grazing animals
// (beast-kit.ts) and are posed the same way, from where their feet stand: `walk` (a slow stepping), `run`, `graze` (the
// flamingo sweeps its bill through the water upside down; the heron waits and strikes once a round) and `raise`.
//
// Metres, facing +x, the bed they stand on at 0. No eyes.
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { reach } from "./creature";
import { TAME_BIRDS } from "./painted-tame";
import { add, each, skins, step, type ClipName, type Posed, type Ring, type Slice } from "./beast-kit";

const DEG = Math.PI / 180,
  TAU = Math.PI * 2,
  h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };

/** How it holds itself: the neck's way (degrees up from level) at five places from breast to head, the bill's, the body's tilt. */
interface Hold {
  neck: [number, number, number, number, number];
  bill: number;
  tilt: number;
}
export interface Wader {
  /** From the hip: along the body, up, half width, up, down, colour. */
  body: Slice[];
  /** One folded wing, the same way; `out` how far to its side. */
  wing: Slice[];
  out: number;
  /** Where the leg comes from (m up, and to the side), thigh and shank, their half widths down to the foot, toes. */
  hip: number;
  side: number;
  leg: [number, number];
  thin: [number, number, number, number];
  toe: number;
  legs: V3;
  neck: { at: [number, number]; long: number; w: (s: number) => number; col: (s: number, up: number) => V3 };
  head: Slice[];
  walk: { stride: number; lift: number; seconds: number };
  run: { stride: number; lift: number; seconds: number };
  hold: { walk: Hold; run: Hold; look: Hold; feed: Hold; strike?: Hold };
  /** Degrees its head sweeps to each side while it feeds. */
  sweep: number;
  /** How many times a round it strikes, one soon after the other (once, after long waiting, if not given). */
  pecks?: number;
  more: (k: Bird) => void;
}
export interface Bird {
  /** What it is all built onto, and its `seen` (beast-kit.ts): for parts of their own making. */
  m: Mesh;
  seen: (s: number, id: number) => void;
  B: (x: number, y: number, z?: number) => V3;
  N: (s: number, up: number, z?: number) => V3;
  H: (f: number, up: number, z?: number) => V3;
  R: () => number;
  detail: number;
  lock: ReturnType<typeof skins>["lock"];
  rod: ReturnType<typeof skins>["rod"];
}
const between = (a: Hold, b: Hold, t: number): Hold => ({ neck: a.neck.map((v, i) => lerp(v, b.neck[i], t)) as Hold["neck"], bill: lerp(a.bill, b.bill, t), tilt: lerp(a.tilt, b.tilt, t) });

export function wade(b: Wader, clip: ClipName, u: number, detail: number): Posed {
  const w = u * TAU,
    m = new Mesh("solid", true),
    flow: number[] = [],
    R = rng(7),
    sk = skins(m, flow, R, detail),
    { hull, seen, rod, lock } = sk;
  let hold = b.hold.look,
    rise = 0,
    turn = 0,
    feet = [
      { x: -0.05 * b.hip, y: 0, lean: 40 },
      { x: 0.09 * b.hip, y: 0, lean: 40 },
    ];
  if (clip === "walk" || clip === "run") {
    const g = clip === "walk" ? b.walk : b.run,
      duty = clip === "walk" ? 0.62 : 0.4,
      nod = clip === "walk" ? 4 : 6,
      h = b.hold[clip];
    feet = [0, 0.5].map((l) => step(u - l, duty, g.stride, g.lift, 0.6));
    rise = (clip === "walk" ? 0.012 : 0.03) * b.hip * Math.cos(w * 2 - 0.4) - (clip === "walk" ? 0.01 : 0.03) * b.hip;
    // the neck goes forward and back with each step
    hold = { neck: h.neck.map((v, i) => v + nod * [-1, -0.6, 0.6, 1, 0][i] * Math.sin(w * 2 - 0.8)) as Hold["neck"], bill: h.bill, tilt: h.tilt + 1.2 * Math.sin(w * 2) };
  } else {
    const t = clip === "raise" ? smooth(0, 1, u) : 0,
      hit = clip !== "graze" || !b.hold.strike ? 0 : b.pecks ? smooth(0.12, 0.2, u) * smooth(0.95, 0.88, u) * Math.max(0, Math.sin(TAU * b.pecks * (u - 0.12) / 0.83 - 0.6)) ** 0.7 : smooth(0.55, 0.66, u) * smooth(0.92, 0.74, u);
    hold = between(b.hold.feed, b.hold.look, t);
    if (b.hold.strike) hold = between(hold, b.hold.strike, hit);
    if (clip === "graze") (turn = b.sweep * Math.sin(w)), (hold = { ...hold, bill: hold.bill + (b.sweep > 10 ? 5 * Math.sin(w * 3) : 0) });
  }
  const tl = hold.tilt * DEG,
    hipY = b.hip + rise,
    B = (x: number, y: number, z = 0): V3 => [x * Math.cos(tl) - y * Math.sin(tl), hipY + x * Math.sin(tl) + y * Math.cos(tl), z],
    // ---- The neck, from the breast.
    K = 24,
    at = (s: number) => {
      const q = clamp(s) * 4,
        i = Math.min(3, Math.floor(q));
      return lerp(hold.neck[i], hold.neck[i + 1], smooth(0, 1, q - i) * 0.5 + (q - i) * 0.5) * DEG;
    },
    yaw = (s: number) => turn * DEG * s,
    line: V3[] = [B(b.neck.at[0], b.neck.at[1])];
  for (let i = 1; i <= K; i++) {
    const s = (i - 0.5) / K,
      a = at(s),
      q = line[i - 1],
      l = b.neck.long / K;
    line.push([q[0] + Math.cos(a) * Math.cos(yaw(s)) * l, q[1] + Math.sin(a) * l, q[2] + Math.cos(a) * Math.sin(yaw(s)) * l]);
  }
  const axes = (a: number, t: number): [V3, V3, V3] => [
      [Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t)],
      [-Math.sin(a) * Math.cos(t), Math.cos(a), -Math.sin(a) * Math.sin(t)],
      [-Math.sin(t), 0, Math.cos(t)],
    ],
    on = (s: number) => {
      const q = clamp(s) * K,
        i = Math.min(K - 1, Math.floor(q));
      return { c: mix(line[i], line[i + 1], q - i), ax: axes(at(s), yaw(s)) };
    },
    N = (s: number, up: number, z = 0): V3 => {
      const q = on(s);
      return add(add(add(q.c, q.ax[0], (s - clamp(s)) * b.neck.long), q.ax[1], up), q.ax[2], z);
    },
    hx = axes(hold.bill * DEG, yaw(1)),
    H = (f: number, up: number, z = 0): V3 => add(add(add(line[K], hx[0], f), hx[1], up), hx[2], z),
    plain = (_t: number, _up: number, own: V3) => own;
  const bodyRing = ([x, y, wd, up, down, col]: Slice, z = 0): Ring => ({ c: B(x, y, z), u: [-Math.sin(tl), Math.cos(tl), 0], s: [0, 0, 1], w: wd, up, down, col: col! });
  // (darker below, where it is in its own shade)
  hull(b.body.map((r) => bodyRing(r)), [6, 9, 13][detail], (_t, up, own) => tone(own, 1 - 0.14 * smooth(-0.1, -0.9, up)), [1, 1, 2][detail]);
  for (const s of [1, -1]) hull(b.wing.map((r) => bodyRing(r, b.out * s * smooth(b.wing[0][0] - 0.12, b.wing[0][0] + 0.08, r[0]))), [5, 6, 9][detail], plain, [1, 1, 2][detail]);
  const n = [6, 11, 18][detail];
  hull(
    Array.from({ length: n + 1 }, (_, i): Ring => {
      const s = i / n,
        q = on(s),
        r = b.neck.w(s);
      return { c: q.c, u: q.ax[1], s: q.ax[2], w: r, up: r * 1.05, down: r * 1.05, col: b.neck.col(s, 0) };
    }),
    [4, 6, 9][detail],
    (t, up) => b.neck.col(t, up),
    1,
  );
  hull(b.head.map(([f, off, wd, up, down, col]): Ring => ({ c: H(f, off), u: hx[1], s: hx[2], w: wd, up, down, col: col! })), [5, 7, 9][detail], plain, [1, 1, 2][detail]);
  seen(0, 0);
  // ---- The legs: the joint one sees is its ankle, and bends back.
  let short = 0;
  feet.forEach((f, i) => {
    const z = b.side * (i ? -1 : 1),
      hip: [number, number] = [B(0.02, 0)[0], B(0.02, 0)[1]],
      air = smooth(0, 0.35 * b.walk.lift, f.y),
      foot: [number, number] = [f.x, f.y + b.thin[3]],
      r = reach(hip, foot, b.leg[0], b.leg[1], -1),
      P = (q: [number, number], k = 1): V3 => [q[0], q[1], z * k];
    if (f.y === 0) short = Math.max(short, Math.hypot(r.end[0] - foot[0], r.end[1] - foot[1]));
    const [a, k, e] = [P(hip, 0.8), P(r.mid), P(r.end)],
      c = b.legs,
      [t0, t1, t2, t3] = b.thin;
    // the thigh is feathered, and goes up into the body
    const thigh = B(0.03, b.body[3][1] - 0.02, z * 0.85),
      few = [3, 5, 7][detail];
    rod([thigh, a, mix(a, k, 0.3), mix(a, k, 0.42), mix(a, k, 0.92), k, mix(k, e, 0.1), mix(k, e, 0.6), e], [t0 * 1.35, t0, t0 * 0.55, t2, t2, t1, t2, t2 * 0.92, t3], (j) => (j < 3 ? tone(b.body[3][5]!, 0.95 - 0.06 * j) : tone(c, j === 5 ? 0.86 : 1)), 0, few);
    // toes: flat on the bed, hanging and drawn together in the air
    for (const [way, long] of [[-32, 1], [0, 1.12], [32, 1], [180, 0.45]].filter((_, j) => detail || !(j % 2 === 1))) {
      const g = way * DEG * (1 - 0.55 * air * (way === 180 ? 0 : 1)),
        d = -72 * DEG * air * (way === 180 ? -1 : 1),
        tip: V3 = [e[0] + Math.cos(g) * Math.cos(d) * b.toe * long, Math.max(0.004, e[1] - t3 * 0.4 + Math.sin(d) * Math.cos(g) * b.toe * long * (way === 180 ? -1 : 1)), e[2] + Math.sin(g) * b.toe * long * 0.9];
      rod([e, mix(e, tip, 0.5), tip], [t3, t3 * 0.7, t3 * 0.25], tone(c, 0.92), 0, few);
    }
  });
  b.more({ m, seen, B, N, H, R, detail, lock, rod });
  seen(0, 0);
  return { mesh: m.done(true), flow: Float32Array.from(flow), short };
}

// ---- The flamingo, 1.35 m with its neck up: pale rose, deeper on the wing, black along the wing's lower edge and the bill's tip.
const FL = { pale: hex("#cbb8b8"), rose: hex("#bd9496"), deep: hex("#a66d72"), dark: hex("#2c2828"), leg: hex("#a27d78"), bill: hex("#b89d90") };
const FLAMINGO: Wader = {
  body: [
    [-0.27, 0.15, 0.012, 0.014, 0.014, FL.pale],
    [-0.2, 0.17, 0.05, 0.045, 0.04, FL.pale],
    [-0.09, 0.185, 0.088, 0.08, 0.08, FL.pale],
    [0.03, 0.185, 0.1, 0.092, 0.105, FL.pale],
    [0.14, 0.195, 0.082, 0.078, 0.095, FL.pale],
    [0.215, 0.215, 0.046, 0.046, 0.055, FL.pale],
    [0.25, 0.23, 0.02, 0.02, 0.022, FL.pale],
  ],
  wing: [
    [-0.33, 0.115, 0.006, 0.008, 0.008, FL.dark],
    [-0.25, 0.14, 0.018, 0.028, 0.03, mix(FL.dark, FL.deep, 0.2)],
    [-0.14, 0.175, 0.03, 0.06, 0.065, mix(FL.rose, FL.deep, 0.4)],
    [0, 0.19, 0.036, 0.078, 0.082, FL.rose],
    [0.1, 0.2, 0.032, 0.062, 0.07, FL.rose],
    [0.165, 0.2, 0.012, 0.024, 0.028, FL.deep],
  ],
  out: 0.072,
  hip: 0.72,
  side: 0.045,
  leg: [0.36, 0.395],
  thin: [0.036, 0.0165, 0.0095, 0.011],
  toe: 0.09,
  legs: FL.leg,
  neck: { at: [0.19, 0.215], long: 0.74, w: (s) => lerp(0.05, 0.026, smooth(0, 0.22, s)) - 0.005 * smooth(0.3, 0.9, s), col: (s, up) => tone(mix(FL.pale, FL.rose, 0.35 * smooth(0.3, 1, s)), 1 - 0.1 * smooth(0.2, -0.8, up)) },
  head: [
    [-0.035, 0, 0.012, 0.016, 0.016, FL.pale],
    [0, 0.004, 0.026, 0.031, 0.03, mix(FL.pale, FL.rose, 0.35)],
    [0.035, 0.002, 0.027, 0.028, 0.032, mix(FL.pale, FL.rose, 0.35)],
    [0.068, -0.004, 0.019, 0.02, 0.026, FL.bill],
    [0.1, -0.016, 0.016, 0.016, 0.026, FL.bill],
    [0.122, -0.042, 0.013, 0.02, 0.022, FL.dark],
    [0.13, -0.068, 0.006, 0.014, 0.01, FL.dark],
  ],
  walk: { stride: 0.56, lift: 0.1, seconds: 1.5 },
  run: { stride: 1.15, lift: 0.17, seconds: 0.55 },
  hold: {
    // an S: forward from the breast, up and a little back, over at the top
    walk: { neck: [28, 74, 108, 92, 18], bill: -24, tilt: 4 },
    run: { neck: [18, 46, 62, 50, 8], bill: -12, tilt: -2 },
    look: { neck: [42, 82, 98, 88, 30], bill: -18, tilt: 8 },
    feed: { neck: [-14, -62, -86, -92, -112], bill: -158, tilt: -13 },
  },
  sweep: 24,
  more(k) {
    const n = [3, 9, 24][k.detail],
      size = [2.1, 1.35, 1][k.detail];
    for (const s of [1, -1])
      // the wing's coverts in rows, lying back; the flight feathers dark below them
      each(n, (t, i) => {
        const x = lerp(0.12, -0.17, t),
          up = 0.055 - 0.11 * h1(i + 2),
          dark = i % 6 === 5;
        k.lock(k.B(x, 0.19 + (dark ? -0.07 : up), s * (0.1 - 0.25 * Math.abs(dark ? 0.09 : up))), sub(k.B(-1, dark ? -0.22 : -0.12, 0.05 * s), k.B(0, 0, 0)), (0.1 + 0.03 * k.R()) * (dark ? 1.3 : 1), 0.021 * size, dark ? FL.dark : tone(mix(FL.rose, h1(i + 5) < 0.4 ? FL.deep : FL.pale, 0.5 * h1(i + 9)), 0.92 + 0.2 * k.R()), 0.006);
      });
    // plumes over its tail
    each([3, 6, 13][k.detail], (t, i) => k.lock(k.B(-0.13 - 0.06 * h1(i), 0.225 - 0.03 * h1(i + 3), 0.1 * (t - 0.5)), sub(k.B(-1, -0.42, 0.5 * (t - 0.5)), k.B(0, 0, 0)), 0.15 + 0.04 * k.R(), 0.019 * size, tone(mix(FL.pale, FL.rose, 0.6 * k.R()), 1), 0.02, 0.25));
  },
};

// ---- The grey heron, 0.95 m with its neck up: slate back, pale neck streaked down the front, black crest and shoulder, a dagger of a bill.
const GREY = { back: hex("#777c82"), pale: hex("#b9b6ae"), dark: hex("#2f3237"), plume: hex("#9a9d9f"), leg: hex("#77705e"), bill: hex("#a08d5c") };
const heron = (HR: typeof GREY): Wader => ({
  body: [
    [-0.27, 0.075, 0.014, 0.014, 0.014, HR.back],
    [-0.2, 0.085, 0.045, 0.036, 0.04, HR.back],
    [-0.08, 0.1, 0.074, 0.066, 0.075, HR.back],
    [0.04, 0.115, 0.082, 0.072, 0.088, HR.pale],
    [0.14, 0.13, 0.062, 0.06, 0.07, HR.pale],
    [0.2, 0.145, 0.034, 0.036, 0.04, HR.pale],
    [0.225, 0.15, 0.014, 0.016, 0.016, HR.pale],
  ],
  wing: [
    [-0.3, 0.05, 0.006, 0.008, 0.008, HR.dark],
    [-0.22, 0.07, 0.018, 0.026, 0.028, HR.dark],
    [-0.1, 0.1, 0.028, 0.056, 0.06, HR.back],
    [0.02, 0.12, 0.032, 0.066, 0.068, HR.back],
    [0.11, 0.135, 0.028, 0.05, 0.056, HR.back],
    [0.165, 0.14, 0.011, 0.02, 0.022, HR.dark],
  ],
  out: 0.06,
  hip: 0.4,
  side: 0.036,
  leg: [0.205, 0.215],
  thin: [0.034, 0.0135, 0.0085, 0.0095],
  toe: 0.085,
  legs: HR.leg,
  neck: {
    at: [0.17, 0.145],
    long: 0.48,
    w: (s) => lerp(0.042, 0.025, smooth(0, 0.35, s)) - 0.004 * smooth(0.6, 1, s),
    // streaks down the front of it
    col: (s, up) => mix(tone(HR.pale, 1 - 0.05 * smooth(0, 0.8, up)), HR.dark, 0.8 * smooth(-0.45, -0.85, up) * smooth(0.1, 0.6, Math.sin(s * 40)) * smooth(0.95, 0.8, s)),
  },
  head: [
    [-0.035, 0.002, 0.012, 0.014, 0.014, HR.dark],
    [0, 0.005, 0.024, 0.026, 0.026, HR.pale],
    [0.035, 0.003, 0.024, 0.023, 0.025, HR.pale],
    [0.065, 0, 0.016, 0.015, 0.017, mix(HR.pale, HR.bill, 0.6)],
    [0.115, -0.002, 0.0105, 0.01, 0.011, HR.bill],
    [0.18, -0.004, 0.003, 0.003, 0.003, tone(HR.bill, 0.75)],
  ],
  walk: { stride: 0.4, lift: 0.09, seconds: 1.9 },
  run: { stride: 0.72, lift: 0.12, seconds: 0.55 },
  hold: {
    walk: { neck: [48, 112, 104, 62, 14], bill: -8, tilt: 20 },
    run: { neck: [40, 74, 78, 50, 10], bill: -4, tilt: 14 },
    look: { neck: [66, 88, 94, 84, 38], bill: 4, tilt: 34 },
    // crouched forward, the neck drawn back to strike
    feed: { neck: [30, 96, 74, -6, -26], bill: -34, tilt: 6 },
    strike: { neck: [2, -22, -50, -56, -56], bill: -58, tilt: -4 },
  },
  sweep: 5,
  more(k) {
    const size = [2, 1.35, 1][k.detail];
    // the black line from brow to crest, and its two long feathers
    for (const s of [1, -1]) {
      k.rod([k.H(0.045, 0.012, 0.02 * s), k.H(0.015, 0.02, 0.02 * s), k.H(-0.03, 0.012, 0.01 * s)], [0.005, 0.0095, 0.007], HR.dark);
      k.lock(k.H(-0.025, 0.012, 0.007 * s), sub(k.H(-1, -0.25, 0.12 * s), k.H(0, 0)), 0.13, 0.0075 * size, HR.dark, 0.05, 0.25);
      each([3, 8, 20][k.detail], (t, i) => {
        const x = lerp(0.1, -0.14, t),
          up = 0.045 - 0.09 * h1(i + 2),
          dark = i % 5 === 4;
        k.lock(k.B(x, 0.115 + (dark ? -0.055 : up), s * (0.084 - 0.25 * Math.abs(dark ? 0.08 : up))), sub(k.B(-1, dark ? -0.2 : -0.14, 0.05 * s), k.B(0, 0, 0)), (0.085 + 0.03 * k.R()) * (dark ? 1.3 : 1), 0.018 * size, dark ? HR.dark : tone(mix(HR.back, HR.plume, 0.7 * h1(i + 9)), 0.9 + 0.2 * k.R()), 0.006);
      });
    }
    // long thin plumes hanging from its breast and over its back
    each([3, 6, 13][k.detail], (t, i) => k.lock(k.B(0.19 - 0.05 * h1(i), 0.115 - 0.02 * h1(i + 2), 0.06 * (t - 0.5)), [0.12 - 0.3 * h1(i + 4), -1, 0.4 * (t - 0.5)], 0.11 + 0.04 * k.R(), 0.0085 * size, tone(HR.pale, 0.88 + 0.2 * k.R()), 0.03));
    each([2, 5, 11][k.detail], (t, i) => k.lock(k.B(0.02 - 0.1 * h1(i), 0.178 - 0.02 * h1(i + 2), 0.09 * (t - 0.5)), sub(k.B(-1, -0.3, 0.3 * (t - 0.5)), k.B(0, 0, 0)), 0.17 + 0.05 * k.R(), 0.01 * size, tone(HR.plume, 0.95 + 0.2 * k.R()), 0.02, 0.15));
  },
});
const HERON = heron(GREY),
  // the egret, white all over, black legged, with a yellow bill and long plumes
  EGRET = heron({ back: hex("#c6c4bc"), pale: hex("#d0cec6"), dark: hex("#b9b8b2"), plume: hex("#d6d4cc"), leg: hex("#34302f"), bill: hex("#a8862f") });

/** Triangles, far, middle and near. */
export const waderBudget = [660, 1400, 3500];
const WADERS: Record<string, Wader> = { flamingo: FLAMINGO, heron: HERON, egret: EGRET, ...TAME_BIRDS };
export const WADING = Object.fromEntries(
  Object.entries(WADERS).map(([name, b]) => {
    const at = (clip: ClipName, u: number) => wade(b, clip, u, 0).mesh.positions,
      ends = (P: ArrayLike<number>, k: number) => { let [l, h] = [9, -9]; for (let i = k; i < P.length; i += 3) (l = Math.min(l, P[i])), (h = Math.max(h, P[i])); return [l, h]; },
      walk = at("walk", 0),
      [rear, front] = ends(walk, 0);
    return [name, { walk: b.walk, run: b.run, front, rear, middle: b.hip + b.body[3][1], head: front - 0.16, top: ends(at("raise", 1), 1)[1], budget: waderBudget, pose: (clip: ClipName, u: number, detail: number) => wade(b, clip, u, detail) }];
  }),
);
