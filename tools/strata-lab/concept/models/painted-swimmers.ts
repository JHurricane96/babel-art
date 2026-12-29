// What swims: the orca, the great whale, the salmon, the sea turtle. One body along a spine that bends, with fins held to it. The clips are the
// grazing animals' (beast-kit.ts), so the card draws them the same way:
//   walk    swimming at its own pace, just under the water    run    fast
//   graze   the whales come up for air, roll over, and go down (the great one shows its tail last); the salmon and the turtle hang in the water
//   raise   a leap, done once: out of the water and back into it (the turtle: puts its head out and takes breath)
// The origin is the top of the water, over its middle; it faces +x. What is under the water is for whoever draws the water to hide. No eyes, no mouths.
import { Mesh, clamp, hex, lerp, mix, rng, smooth, sub, tone, type V3 } from "./mesh";
import { add, skins, type Beast4, type ClipName, type Posed, type Ring } from "./beast-kit";

const TAU = Math.PI * 2,
  DEG = Math.PI / 180;
/** A fin: where along the body it begins (0 tail to 1 nose) and how far round it (degrees up from its side), its length, its breadth at the root, how far it is swept back (m), how it hangs (degrees below level), how far it beats. */
interface Fin { s: number; round: number; long: number; wide: number; sweep: number; hang: number; beat?: number; tip?: number; col: [V3, V3] }
interface Swimmer {
  /** Metres from tail to nose; and its form: share of that, half width, up, down (shares of its length). */
  long: number;
  form: [number, number, number, number][];
  /** Its skin: `t` tail to nose, `up` -1 beneath to 1 on top. */
  skin: (t: number, up: number) => V3;
  fins: Fin[];
  /** The one on its back: where, how high, how broad, how far swept back (shares of its length). */
  back?: { s: number; high: number; wide: number; sweep: number; col: V3 };
  /** Its tail fin: from tip to tip, how broad; level (a whale's) or upright. */
  tail?: { span: number; wide: number; level: boolean; col: [V3, V3] };
  /** How far under the water its middle is as it swims (m), how far the tail goes, how many waves are on it; metres and seconds a beat. */
  deep: number;
  swing: number;
  waves: number;
  beat: [metres: number, seconds: number];
  fast: [metres: number, seconds: number];
  /** Its leap: how high its middle comes (m), how far it turns over in it (degrees from going up to going down), and how far it goes forward. */
  leap: { high: number; turn: number; far: number };
  air: "roll" | "roll and tail" | "none";
}
function swim(b: Swimmer, clip: ClipName, u: number, detail: number): Posed {
  const w = u * TAU,
    L = b.long,
    m = new Mesh("solid", true),
    flow: number[] = [],
    { hull, seen, sheet } = skins(m, flow, rng(5), detail);
  // where its middle is, which way it points, how its back bends (degrees from end to end, up in its middle), how strongly it swims, how its paired fins are held
  let [x, y, pitch, arch, swing, fins, bank] = [0, -b.deep, 0, 0, b.swing, 0, 0];
  if (clip === "run") (swing *= 1.35), (y = -b.deep * 0.8), (pitch = 2 * Math.sin(w));
  else if (clip === "graze") {
    if (b.air === "none") (swing *= 0.35), (y += 0.03 * L * Math.sin(w));
    else {
      // up, along the top, over, and down again; u 0 and 1 are the same place under the water
      const up = smooth(0, 0.3, u) * smooth(0.98, 0.62, u);
      y = -b.deep * lerp(2.1, 0.35, up);
      pitch = 11 * smooth(0, 0.14, u) * smooth(0.36, 0.2, u) - (b.air === "roll" ? 20 : 34) * smooth(0.4, 0.68, u) * smooth(1, 0.84, u);
      arch = (b.air === "roll" ? 38 : 58) * smooth(0.28, 0.52, u) * smooth(0.98, 0.7, u) - (b.air === "roll" ? 0 : 46) * smooth(0.6, 0.76, u) * smooth(1, 0.88, u);
      if (b.air !== "roll") y += 0.13 * L * smooth(0.55, 0.74, u) * smooth(0.96, 0.8, u);
      swing *= 0.5;
    }
  } else if (clip === "raise") {
    const t = u * 2 - 1,
      { high, turn, far } = b.leap;
    y = lerp(-0.62 * L, high, Math.max(0, 1 - t * t) ** 0.9);
    x = far * t * 0.5;
    pitch = -turn * 0.5 * Math.sin((t * Math.PI) / 2) ;
    arch = 26 * smooth(-0.4, 0.5, t) - 14 * smooth(0, -0.7, t);
    swing *= smooth(0.2, -0.5, t) + 0.25;
    fins = 1 - Math.abs(t);
    bank = b.air === "none" ? 0 : 50 * smooth(-0.3, 0.6, t);
  }
  const F = b.form.map((r) => r.map((v) => v * L)),
    N = 60,
    level = b.tail?.level ?? true,
    wave = (s: number) => swing * L * Math.max(0, 1 - s) ** 1.7 * Math.sin(w - b.waves * TAU * (1 - s)) + 0.12 * swing * L * s * Math.sin(w + 1),
    lean = (s: number) => (pitch - arch * (s - 0.55)) * DEG + (level ? (wave(s + 0.01) - wave(s - 0.01)) / (0.02 * L) : 0),
    yaw = (s: number) => (level ? 0 : (wave(s + 0.01) - wave(s - 0.01)) / (0.02 * L)),
    line: V3[] = [[0, 0, 0]];
  for (let i = 1; i <= N; i++) {
    const s = (i - 0.5) / N,
      d = L / N;
    line.push(add(line[i - 1], [Math.cos(lean(s)) * Math.cos(yaw(s)) * d, Math.sin(lean(s)) * d, Math.cos(lean(s)) * Math.sin(yaw(s)) * d]));
  }
  const on = (s: number): V3 => { const q = clamp(s) * N, i = Math.min(N - 1, Math.floor(q)); return mix(line[i], line[i + 1], q - i); },
    mid = on(0.56),
    ro = bank * DEG,
    /** Its middle at a place along it, and the way it goes, its up and its side there. */
    at = (s: number) => {
      const a = lean(s),
        c = yaw(s),
        go: V3 = [Math.cos(a) * Math.cos(c), Math.sin(a), Math.cos(a) * Math.sin(c)],
        u0: V3 = [-Math.sin(a) * Math.cos(c), Math.cos(a), -Math.sin(a) * Math.sin(c)],
        s0: V3 = [-Math.sin(c), 0, Math.cos(c)];
      return { c: add(sub(on(s), mid), [x, y, 0]), go, u: add(add([0, 0, 0], u0, Math.cos(ro)), s0, Math.sin(ro)), s: add(add([0, 0, 0], s0, Math.cos(ro)), u0, -Math.sin(ro)) };
    },
    size = (s: number, k: number) => { let i = 0; while (i < F.length - 2 && b.form[i + 1][0] < s) i++; return lerp(F[i][k], F[i + 1][k], clamp((s - b.form[i][0]) / (b.form[i + 1][0] - b.form[i][0]))); },
    n = F.length - 1;
  hull(b.form.map(([s], i): Ring => ({ ...at(s), w: F[i][1], up: F[i][2], down: F[i][3], col: b.skin(s, 0) })), [10, 14, 24][detail], (t, up) => { const q = t * n, i = Math.min(n - 1, Math.floor(q)); return b.skin(lerp(b.form[i][0], b.form[i + 1][0], q - i), up); }, [1, 3, 6][detail]);
  seen(0, 0.5);
  const J = [2, 3, 5][detail],
    I = [2, 4, 7][detail],
    /** A fin's outline: broad at the root, its fore edge bowed, its end rounded or pointed. */
    blade = (root: V3, go: V3, out: V3, down: V3, f: { long: number; wide: number; sweep: number; tip?: number }, thick: number, c: (o: number) => V3) =>
      sheet(
        Array.from({ length: J + 1 }, (_, j) =>
          Array.from({ length: I + 1 }, (_, i): V3 => {
            const o = i / I,
              broad = f.wide * lerp(1, f.tip ?? 0.25, o ** 1.2) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (o - 0.8) / 0.2) ** 2)),
              e = j / J;
            return add(add(add(root, out, f.long * o), go, 0.35 * f.wide - f.sweep * o ** 1.5 - broad * e), down, 0.16 * f.long * o * o);
          }),
        ),
        thick,
        c,
      );
  for (const f of b.fins)
    for (const side of [1, -1]) {
      const q = at(f.s),
        g = f.round * DEG,
        root = add(add(q.c, q.s, side * size(f.s, 1) * 0.86 * Math.cos(g)), q.u, (g > 0 ? size(f.s, 2) : size(f.s, 3)) * Math.sin(g) * 0.86),
        h = (f.hang + (f.beat ?? 0) * Math.sin(clip === "raise" ? 0.6 : w) - 34 * fins) * DEG,
        out = add(add([0, 0, 0], q.s, side * Math.cos(h)), q.u, -Math.sin(h));
      blade(root, q.go, out, q.u, { ...f, long: f.long * L, wide: f.wide * L, sweep: f.sweep * L }, 0.012 * L * f.wide * 8, (o) => mix(f.col[0], f.col[1], o));
    }
  if (b.back) {
    const f = b.back,
      q = at(f.s);
    blade(add(q.c, q.u, size(f.s, 2) * 0.9), q.go, q.u, [0, 0, 0], { long: f.high * L, wide: f.wide * L, sweep: f.sweep * L, tip: 0.2 }, 0.014 * L * f.wide * 6, () => f.col);
  }
  if (b.tail) {
    const f = b.tail,
      q = at(0.015);
    for (const side of [1, -1]) blade(q.c, q.go, level ? add([0, 0, 0], q.s, side) : add([0, 0, 0], q.u, side), [0, 0, 0], { long: (f.span * L) / 2, wide: f.wide * L, sweep: f.wide * L * 0.95, tip: 0.3 }, 0.01 * L * f.wide * 8, (o) => mix(f.col[0], f.col[1], o));
  }
  seen(0, 0);
  return { mesh: m.done(true), flow: Float32Array.from(flow), short: 0 };
}

const OR = { black: hex("#26282c"), white: hex("#cfccc4"), saddle: hex("#75787b") },
  WL = { back: hex("#363d45"), side: hex("#48515a"), pale: hex("#a9aaa5"), white: hex("#c4c4be") },
  SA = { back: hex("#55625f"), side: hex("#a3a59c"), belly: hex("#c4beb0"), red: hex("#a55d4c"), dark: hex("#3c4543") },
  TU = { shell: hex("#5d5236"), rim: hex("#8f8156"), under: hex("#b7a878"), skin: hex("#6d6749"), edge: hex("#a09468") };
const KINDS: Record<string, Swimmer> = {
  // 6.5 m, black, with a white patch by its head, white beneath, a grey saddle; a tall fin on its back
  orca: {
    long: 6.5,
    form: [[0, 0.012, 0.018, 0.018], [0.05, 0.018, 0.028, 0.028], [0.16, 0.04, 0.052, 0.05], [0.32, 0.078, 0.082, 0.08], [0.5, 0.102, 0.1, 0.102], [0.66, 0.104, 0.1, 0.104], [0.8, 0.088, 0.086, 0.09], [0.9, 0.064, 0.064, 0.066], [0.965, 0.038, 0.036, 0.04], [1, 0.012, 0.012, 0.014]],
    skin: (t, up) => {
      const belly = smooth(-0.5, -0.62, up - 0.34 * smooth(0.2, 0.3, t) * smooth(0.46, 0.36, t) - 0.25 * smooth(0.86, 0.95, t)) * smooth(0.14, 0.2, t),
        patch = smooth(1.1, 0.85, Math.hypot((t - 0.865) / 0.045, (up - 0.36) / 0.2)),
        saddle = 0.8 * smooth(1.1, 0.6, Math.hypot((t - 0.44) / 0.075, (up - 0.85) / 0.35));
      return mix(mix(OR.black, OR.saddle, saddle), OR.white, Math.max(belly, patch));
    },
    fins: [{ s: 0.77, round: -28, long: 0.17, wide: 0.105, sweep: 0.07, hang: 28, beat: 7, tip: 0.75, col: [OR.black, OR.black] }],
    back: { s: 0.56, high: 0.2, wide: 0.13, sweep: 0.1, col: OR.black },
    tail: { span: 0.27, wide: 0.075, level: true, col: [OR.black, OR.black] },
    deep: 0.75, swing: 0.055, waves: 0.6, beat: [4.4, 1.7], fast: [7, 1.1],
    leap: { high: 1.9, turn: 105, far: 6 }, air: "roll",
  },
  // 13 m, slate, furrowed and pale beneath, arms a third of its length, a small fin far back
  whale: {
    long: 13,
    form: [[0, 0.01, 0.014, 0.014], [0.05, 0.016, 0.026, 0.024], [0.16, 0.036, 0.05, 0.046], [0.3, 0.07, 0.076, 0.076], [0.46, 0.102, 0.096, 0.108], [0.6, 0.118, 0.1, 0.126], [0.72, 0.116, 0.092, 0.128], [0.83, 0.1, 0.07, 0.112], [0.92, 0.074, 0.044, 0.084], [0.975, 0.045, 0.024, 0.05], [1, 0.016, 0.01, 0.018]],
    skin: (t, up) => mix(mix(WL.side, WL.back, smooth(-0.1, 0.5, up)), tone(WL.pale, 0.78 + 0.24 * smooth(-0.2, 0.5, Math.sin(Math.asin(clamp(up, -1, 1)) * 26))), smooth(-0.22, -0.42, up) * smooth(0.42, 0.56, t)),
    fins: [{ s: 0.73, round: -24, long: 0.31, wide: 0.075, sweep: 0.12, hang: 22, beat: 9, tip: 0.5, col: [WL.side, WL.white] }],
    back: { s: 0.34, high: 0.03, wide: 0.07, sweep: 0.04, col: WL.back },
    tail: { span: 0.33, wide: 0.085, level: true, col: [WL.back, WL.side] },
    deep: 1.5, swing: 0.045, waves: 0.55, beat: [6.5, 3.6], fast: [9, 2.4],
    leap: { high: 2.6, turn: 78, far: 6 }, air: "roll and tail",
  },
  // 0.85 m, silver under a dark back, flushed with red as it goes up the river
  salmon: {
    long: 0.85,
    form: [[0, 0.012, 0.05, 0.05], [0.06, 0.018, 0.042, 0.042], [0.18, 0.034, 0.062, 0.06], [0.36, 0.055, 0.095, 0.094], [0.55, 0.066, 0.112, 0.114], [0.72, 0.064, 0.1, 0.106], [0.86, 0.05, 0.072, 0.08], [0.95, 0.032, 0.04, 0.05], [1, 0.012, 0.014, 0.02]],
    skin: (t, up) => mix(mix(mix(SA.side, SA.red, 0.75 * smooth(0.9, 0.78, t) * smooth(-0.75, -0.1, up)), SA.back, smooth(0.15, 0.62, up)), SA.belly, smooth(-0.45, -0.85, up)),
    fins: [{ s: 0.76, round: -42, long: 0.12, wide: 0.05, sweep: 0.06, hang: 40, beat: 14, col: [SA.side, SA.dark] }, { s: 0.42, round: -60, long: 0.08, wide: 0.05, sweep: 0.05, hang: 55, col: [SA.side, SA.dark] }],
    back: { s: 0.55, high: 0.085, wide: 0.13, sweep: 0.07, col: SA.dark },
    tail: { span: 0.27, wide: 0.1, level: false, col: [SA.back, SA.dark] },
    deep: 0.2, swing: 0.085, waves: 0.85, beat: [0.6, 0.5], fast: [0.85, 0.26],
    leap: { high: 0.95, turn: 95, far: 1.5 }, air: "none",
  },
  // 1.15 m, a flat shell, long wings for forelegs
  turtle: {
    long: 1.15,
    form: [[0, 0.02, 0.012, 0.014], [0.04, 0.09, 0.04, 0.035], [0.16, 0.24, 0.1, 0.06], [0.34, 0.33, 0.145, 0.075], [0.52, 0.345, 0.15, 0.078], [0.66, 0.29, 0.115, 0.07], [0.745, 0.17, 0.07, 0.055], [0.765, 0.075, 0.05, 0.05], [0.84, 0.068, 0.05, 0.05], [0.91, 0.08, 0.06, 0.056], [0.97, 0.055, 0.042, 0.04], [1, 0.016, 0.014, 0.014]],
    skin: (t, up) => {
      if (t > 0.752) return mix(TU.skin, TU.edge, 0.6 * smooth(0, -0.6, up));
      // plates: a net of pale lines over the shell
      const g = Math.asin(clamp(up, -1, 1)) / DEG,
        net = Math.max(smooth(0.86, 0.98, Math.abs(Math.cos(t * 21))), smooth(9, 3, Math.abs(Math.abs(g - 90) - 32)));
      return up < -0.05 ? TU.under : mix(mix(TU.shell, TU.rim, 0.6 * net), TU.rim, smooth(0.3, 0.05, up));
    },
    fins: [{ s: 0.68, round: -6, long: 0.5, wide: 0.17, sweep: 0.26, hang: 4, beat: 34, tip: 0.35, col: [TU.skin, TU.edge] }, { s: 0.1, round: -6, long: 0.2, wide: 0.13, sweep: 0.13, hang: 10, beat: 8, tip: 0.6, col: [TU.skin, TU.edge] }],
    deep: 0.3, swing: 0.004, waves: 0.3, beat: [0.9, 2], fast: [1.4, 1.1],
    leap: { high: -0.08, turn: 28, far: 0 }, air: "none",
  },
};
/** Triangles, far, middle and near. */
export const swimmerBudget = [700, 2100, 6000];
export const SWIMMERS: Record<string, Beast4> = Object.fromEntries(
  Object.entries(KINDS).map(([name, b]) => {
    const ends = (P: ArrayLike<number>, k: number) => { let [l, h] = [99, -99]; for (let i = k; i < P.length; i += 3) (l = Math.min(l, P[i])), (h = Math.max(h, P[i])); return [l, h]; },
      [rear, front] = ends(swim(b, "walk", 0, 0).mesh.positions, 0);
    return [name, { walk: { stride: b.beat[0], seconds: b.beat[1] }, run: { stride: b.fast[0], seconds: b.fast[1] }, front, rear, middle: -b.deep, head: front - 0.16 * b.long, top: ends(swim(b, "raise", 0.5, 0).mesh.positions, 1)[1], under: 1.4 * b.long + b.deep, budget: swimmerBudget, pose: (clip: ClipName, u: number, detail: number) => swim(b, clip, u, detail) }];
  }),
);
