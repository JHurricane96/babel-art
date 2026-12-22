// A dry canyon on an ordinary afternoon. Red and cream rock in bands, a high hard sun, half the floor in violet shade. A string of wild
// goats goes along a ledge and, one after another, over two pillars to the other wall, a kid only at the third try; stones rattle down; below
// them the four walk through; two lizards lie on a hot rock before us, and are off as they come; vultures turn over all of it. Nothing here is rare.
// The camera stands on the canyon's floor and looks up it (-z).
import type { Cast, Stage, V3 } from "../stage";
import { beast, beasts, type Build, type Now } from "../beasts";
import { chaff, dust, grasses, knocks, type Tuft } from "../flow";
import { SIZES, SOARER, goatOf, vulture } from "../wild";
import { LOW, acted, leaper, strideOf, through, way, type Hold, type Knot } from "../steps";
import { basker, paced } from "../lizard";
import { route } from "./storm";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 as P3 } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 7000, z + 7000, k), TAU = Math.PI * 2;

// ---- The rock. W1, a wall across the left that ends in a nose; a pillar; W2, the wall on the right; more of them behind.
// (by the gap its edge runs straight, for the leap)
const face = (x: number) => lerp(-20.5 - 0.16 * (x + 10) - 2.2 * Math.sin(x / 7.5 + 0.6) - 1.0 * Math.sin(x / 3.1), -24.0, smooth(-10, -2, x));
const EDGE = 2.2, LINE = -26.0, PERCHES = [3.8, 8.3, 12.85], PILLAR: V3 = [EDGE + PERCHES[0] + 0.1, 7.4, LINE], SECOND: V3 = [EDGE + PERCHES[1] + 0.1, 7.8, LINE], NOSE = 3.4;
/** The front of the rock on the right: it faces us at first and then comes round towards us, out of the sun; and its left end. */
const front = (x: number) => -24.75 + 0.475 * (Math.hypot(x - 18.5, 2.2) + x - 18.5), left = (z: number) => EDGE + 11.35 + 5 * smooth(-31, -40, z) + 6 * smooth(-40, -62, z);
/** How the rock steps up, `s` metres into it: scree, a cliff, the goats' ledge, a cliff, a shelf, the top. */
const steps = (s: number, high: number) => 1.5 * smooth(-5.5, -0.4, s) + 5.9 * smooth(-0.5, 0.9, s) + 0.25 * smooth(0.9, 3.4, s) + 8.4 * smooth(3.5, 5.2, s) + 0.8 * smooth(5.2, 8.6, s) + (high - 16) * smooth(8.6, 11.4, s) + 5 * smooth(12, 30, s);
const y = (x: number, z: number): number => {
  const a = n01(x / 9, z / 9, 1) - 0.5, b = n01(x / 2.6, z / 2.6, 2) - 0.5, r = Math.hypot(x, z);
  let g = 0.32 * a + 0.1 * b + 0.05 * Math.sin((z + 0.5 * x) * 2.4 + 5 * a) * smooth(26, 8, r) + 0.02 * Math.max(0, Math.abs(x) - 8);
  const wob = 2.4 * a + 0.9 * b, s1 = Math.min(face(x) - z, (NOSE - x) * 1.15 + 0.6 * b, 60) + (wob * smooth(-26, -8, x) * 0.6 + 0.35 * b) * (1 - 0.85 * smooth(-7, -1, x));
  if (s1 > -6) g = Math.max(g, steps(s1, 27 + 0.35 * Math.max(0, -x - 6) + 6 * (n01(x / 13, 3, 4) - 0.5)));
  for (const q of [PILLAR, SECOND]) g = Math.max(g, 1.5 * smooth(5.4, 1.2, Math.hypot(x - q[0], z - q[2]) + 0.4 * b));
  // the rock on the right: its ledge takes the goats on, out of the picture
  const s2 = Math.min((front(x) - z) * 0.86, x - left(z)) + 0.2 * b, tall = lerp(24, 36, smooth(-30, -48, z));
  if (s2 > -6) g = Math.max(g, steps(s2, tall));
  if (z < -44) {
    // farther walls, one behind the other, left and right of the way through
    const m = 20 + 5 * Math.sin(z / 31), w = lerp(27, 30, smooth(-60, -190, z)), s4 = Math.abs(x - m) - w + 9 * (n01(x / 19, z / 19, 5) - 0.5) + 4 * (n01(x / 6, z / 6, 6) - 0.5);
    if (s4 > -6) g = Math.max(g, steps(s4 * 0.8, lerp(30, 62, smooth(-60, -230, z)) * (0.85 + 0.35 * n01(x / 40, z / 40, 7))));
    if (z < -230) g = Math.max(g, 70 * smooth(-240, -330, z + 30 * (n01(x / 40, z / 40, 8) - 0.5)));
  }
  return g;
};
const BEDS = ["#a5694f", "#b98266", "#985a48", "#c79c7e", "#ad7258", "#bd8c70", "#9f6350"], BED = 1.15;
/** The same bands, for rock that is a model. */
const band = (x: number, h: number, z: number): P3 => { const u = h / BED + 1.5 * n01((x + z) * 0.05, h * 0.05, 9) + 200, i = Math.floor(u), c = (k: number) => hex(BEDS[((k * 7 + Math.floor(5 * n01(k * 3.3, 1, 11))) % 7 + 7) % 7]); return tone(mix(c(i), c(i + 1), smooth(0.55, 1, u - i)), 0.82 + 0.36 * n01((x + z) * 0.4, h * 0.3, 10)); };
/** Where a goat may stand: the land, and the tops of the two pillars. */
const TOP = 1.02, stand = (x: number, z: number) => Math.max(y(x, z), ...[PILLAR, SECOND].map((q) => (Math.hypot(x - q[0], z - q[2]) < TOP + 0.1 ? q[1] - 0.1 : -9)));
/** A pillar the canyon has left: its hard beds stand out, its soft ones are worn in; split from the top; its top nearly level. */
function pillar(q: V3, seed: number) {
  const m = new Mesh("solid", true), N = 72, M = 150, R = 5, top = q[1] - 0.1, ids: number[][] = [], beds = (h: number, c: number, s: number) => h / 0.8 + 1.5 * n01(h * 0.5 + seed * 3, 2, 68) + 0.3 * n01(c * 1.5 + seed, s * 1.5, 67), at = (i: number, v: number): V3 => {
    const w = (i / N) * TAU, h = lerp(-0.3, top, v), c = Math.cos(w), s = Math.sin(w), lump = n01(c * 0.9 + seed * 7, s * 0.9 + h * 0.05, 61) - 0.5, B0 = beds(h, c, s), B1 = Math.floor(B0), bed = lerp(n01(B1 * 7.3 + seed * 31, 1, 62), n01((B1 + 1) * 7.3 + seed * 31, 1, 62), smooth(0.78, 1, B0 - B1)) - 0.5, fine = n01(c * 3.4 + seed, s * 3.4 + h * 2.2, 63) - 0.5, joint = Math.exp(-(((((((w + 0.9 * lump + 0.5 * (n01(h * 0.7, seed * 5, 66) - 0.5) + seed) % 1.57) + 1.57) % 1.57) - 0.78) / 0.055) ** 2)),
      r = (TOP + 0.05 + 0.46 * (1 - v) ** 1.6 + 1.1 * smooth(1.6, 0.0, h) ** 2 + 0.12 * lump + 0.17 * bed + 0.05 * fine - 0.03 * joint * smooth(0.45, 0.6, n01(h * 0.8 + seed * 9, Math.floor(w / 1.57) * 5, 65)) - 0.05 * smooth(0.12, 0, Math.abs(B0 - B1 - 0.9))) * (1 - 0.07 * smooth(top - 0.12, top, h));
    return [q[0] + r * c, h, q[2] + r * s];
  };
  for (let j = 0; j <= M; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => { const v = j / M, p = at(i, v), n = norm([0, 1, 2].map((e) => { const a = at(i + 0.5, v), b = at(i - 0.5, v), c = at(i, Math.min(1, v + 0.004)), d = at(i, v - 0.004), U = sub(c, d), V = sub(a, b); return U[(e + 1) % 3] * V[(e + 2) % 3] - U[(e + 2) % 3] * V[(e + 1) % 3]; }) as P3), o = sub(p, [q[0], p[1], q[2]]); return m.v(p, tone(mix(band(...p), hex("#ad7258"), 0.3), 1 - 0.3 * smooth(0.14, 0, Math.abs(((beds(p[1], Math.cos((i / N) * TAU), Math.sin((i / N) * TAU)) % 1) + 1) % 1 - 0.9))), n[0] * o[0] + n[2] * o[2] < 0 ? ([-n[0], -n[1], -n[2]] as P3) : n); }));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  // its top
  let was = ids[M];
  for (let k = 1; k <= R; k++) { const row = Array.from({ length: N + 1 }, (_, i) => { const e = at(i, 1), f = 1 - k / R, x = lerp(q[0], e[0], f), z = lerp(q[2], e[2], f), h = top + 0.02 * (n01(x * 3, z * 3, 64) - 0.5) * (1 - f); return m.v([x, h, z], tone(band(x, h, z), 1.08), [0, 1, 0]); }); for (let i = 0; i < N; i++) m.quad(was[i], row[i], row[i + 1], was[i + 1]); was = row; }
  return m.done();
}
/** An arch of rock from foot to foot, `up` metres high in the middle. */
function arch(a: V3, b: V3, up: number, r0: number, r1: number) {
  const m = new Mesh("solid", true), N = 46, S = 22, rows: number[][] = [], at = (t: number): V3 => { const k = Math.sin(Math.PI * t) ** 0.56; return [lerp(a[0], b[0], t) + 0.5 * Math.sin(t * 7), lerp(a[1], b[1], t) + up * k, lerp(a[2], b[2], t) + 1.4 * Math.sin(t * 5)]; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = at(t), d = norm(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01)))), side: V3 = norm([-d[2], 0, d[0]]), o: V3 = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]], r = lerp(r0, r1, Math.sin(Math.PI * t) ** 0.8);
    rows.push(Array.from({ length: S }, (_, k) => { const w = (k / S) * TAU, q = r * (0.88 + 0.3 * n01(i * 0.12 + 3, Math.cos(w) * 1.2 + Math.sin(w) * 1.7 + 9, 12)), v: V3 = [p[0] + (side[0] * Math.cos(w) * 1.15 + o[0] * Math.sin(w)) * q, p[1] + (side[1] * Math.cos(w) * 1.15 + o[1] * Math.sin(w)) * q, p[2] + (side[2] * Math.cos(w) * 1.15 + o[2] * Math.sin(w)) * q]; return m.v(v, band(...v), norm([side[0] * Math.cos(w) + o[0] * Math.sin(w), side[1] * Math.cos(w) + o[1] * Math.sin(w), side[2] * Math.cos(w) + o[2] * Math.sin(w)])); }));
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) m.quad(rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % S], rows[i][(k + 1) % S]);
  return m.done();
}

// ---- The goats: along the ledge, over to the pillar, over to the next, over to the rock on the right, and on along it (steps.ts). Each has one act, the same for all of its
// kind; `T` is when it leaves the first edge.
const SECS = 18, SLOW = 0.85, clock = (t: number) => SLOW * t;
/** How fast things fall. The film is a little slowed down, and the goats are drawn about 1.35 times their size: both make a fall look slow, and what falls slowly looks light. So the goats fall as much faster. */
const FALLS = 9.8 / SLOW ** 2, GOATS_FALL = FALLS * 1.3;
const LEDGE = way([[-34, -0.0], [-27, 0], [-20, 0], [-14, 0], [-9, 0], [-5, 0], [-2, 0], [EDGE, 0], [EDGE + 4, 0], [EDGE + 8.5, 0], [EDGE + 12.9, 0], [17.6, 1], [20, 1], [22.5, 1], [26, 1], [31, 1]].map(([x, k]): [number, number] => [x, k ? front(x) - 1.75 / 0.86 : x < -1 ? face(x) - 1.8 : LINE]), 7, 1.1);
interface Kind { build: Build; size: number; T: number[]; tints: string[]; act: ReturnType<typeof leaper>; stride: ReturnType<typeof strideOf>; detail: number }
const kind = (build: Build, size: number, fly: number, slow: number, T: number[], tints: string[], doubts?: number): Kind => ({ build, size, T, tints, detail: 2, act: leaper({ build, size, way: LEDGE, ground: stand, perches: PERCHES, fly, slow, g: GOATS_FALL, before: 1.3, after: 1.45, doubts }), stride: strideOf(build, size, 1.3) });
/** Greyer and paler than the rock behind them, dark in the leg, so that they stand out from it. */
const pale = (b: Build, coat: string): Build => ({ ...b, coat: hex(coat), belly: hex("#e4d9c4"), trunk: b.trunk.map(([x, y0, w, h, c]) => [x, y0, w, h, c && mix(hex(coat), c, 0.4)]) }), YOUNG = pale(goatOf(0.16), "#b09f88"), GOATS: Kind[] = [
  kind(pale(goatOf(1), "#8f8373"), 1.25, 0.56, 1.8, [0.95, 12.2, 16.7], ["#ffffff", "#d8ccbe", "#f6eee2"]),
  kind(pale(goatOf(0.45), "#a69680"), 1.04, 0.56, 2.2, [3.15, 9.95, 14.35], ["#f4e8d8", "#ffffff", "#e6dac8"]),
  kind({ ...YOUNG, head: YOUNG.head.map(([f, u, w, h, c]) => [f * 0.92, u, w * 1.2, h * 1.2, c]) }, 0.74, 0.56, 3.0, [7.4], ["#ffffff"], 2.1),
];
const POSES = 40, ACT = GOATS.map((k) => Math.ceil((k.act.to - k.act.from) * POSES) + 1);
const goatAt = (k: Kind, i: number, t: number): Now => {
  const a = k.act, u = t - k.T[i], r = a.root(u), s = a.s(u), walk = a.phase(u), far = s < -36 || s > 27;
  if (u < a.from || u > a.to) return { ...r, clip: 0, u: walk, gone: far };
  // (the act begins and ends in its walk: the two are one there, but for the ground's own unevenness)
  const w = Math.max(smooth(a.from + 0.3, a.from, u), smooth(a.to - 0.3, a.to, u));
  return { ...r, clip: 1, u: (u - a.from) / (a.to - a.from), to: w > 0 ? [0, walk, w] : undefined, gone: far };
};
const feet = (p: [number, number]): V3 => [p[0], stand(...p), p[1]];
/** One old one stands on the point above them the whole time, against the sky; two more feed on the scree. What they do goes round in 12 seconds. */
const ROUND = 12, STILL = 64, OLD = goatOf(1), idler = (build: Build, size: number, at: [number, number], go: [number, number], neck: Knot[], head: Knot[], sway: number) => {
  const l = Math.hypot(...go), g: [number, number] = [go[0] / l, go[1] / l], w = way([[at[0] - 5 * g[0], at[1] - 5 * g[1]], at, [at[0] + 5 * g[0], at[1] + 5 * g[1]]], 1, 0.1), stand = (i: number): Hold[] => { const L = i < 2 ? build.hind : build.fore; return [{ on: -1e6, off: 1e6, s: size * (L.at[0] + [-0.1, 0.06, 0.05, -0.02][i]), side: size * L.z * (i % 2 ? -1 : 1) }]; }, n = through(neck), h = through(head), un = (s: number) => { const [x, z] = w.at(s); return y(x, z); }, slope = Math.atan2(un(0.4 * size) - un(-0.45 * size), 0.85 * size) * 57.3, H = (un(0.4 * size) + un(-0.45 * size)) / 2 + size * (build.back - LOW), lap = (t: number) => ((t % ROUND) + ROUND) % ROUND, turn = (t: number, k: number) => Math.sin((TAU * k * t) / ROUND);
  return { ...acted({ build, size, way: w, ground: y, s: (t) => sway * turn(t, 1), high: (t) => H + 0.008 * turn(t, 4), holds: [stand(0), stand(1), stand(2), stand(3)], bearing: (t) => ({ pitch: slope + 0.6 * turn(t, 2) + 7 * Math.min(0, n(lap(t))) / 104, arch: 3 + turn(t, 4), neck: n(lap(t)), head: h(lap(t)), tail: -66 + 16 * Math.max(0, turn(t, 9)) * Math.max(0, turn(t, 2)) }) }), build, size };
};
const LOOKS: [Knot[], Knot[]] = [[[0, 4, 0], [2.4, 6], [3.2, 16], [6.0, 14], [6.8, 2], [9.5, 0], [10.4, 8], [12, 4, 0]], [[0, -4, 0], [2.4, -5], [3.2, -14], [6, -12], [6.8, 6], [9.5, 7], [10.4, -6], [12, -4, 0]]],
  FEEDS = (d: number): [Knot[], Knot[]] => { const bite = (t: number, k: number): Knot => [t, -104 + k, undefined]; return [[[0, -102, 0], bite(1, 5), bite(1.7, -2), bite(2.6, 4), [3.4 + d, -101], [4.4 + d, 6], [6.2 + d, 8], [7.4 + d, -98], bite(8.6 + d, 4), bite(9.4 + d, -2), [12, -102, 0]], [[0, 12, 0], [1, 22], [1.7, 9], [2.6, 20], [3.4 + d, 12], [4.4 + d, -4], [6.2 + d, -7], [7.4 + d, 12], [8.6 + d, 21], [9.4 + d, 9], [12, 12, 0]]]; };
const IDLE = [idler(OLD, 1.45, [-2.6, face(-2.6) - 6.9], [0.95, 0.3], ...LOOKS, 0.02), idler(pale(goatOf(0.45), "#a69680"), 1.15, [-9.5, face(-9.5) + 2.6], [-0.86, 0.5], ...FEEDS(0), 0.05), idler(pale(goatOf(0.45), "#9c8c76"), 1.05, [-12.8, face(-12.8) + 3.2], [0.92, 0.35], ...FEEDS(1.1), 0.05)];

// ---- Stones their feet send down: each falls, strikes the cliff's foot, and hops on.
const S = rng(8), STONES = Array.from({ length: 26 }, (_, i) => { const all = GOATS.flatMap((k) => k.T.map((T) => ({ k, T }))), { k, T } = all[i % all.length], land = i % 3 === 2, t = T + (land ? k.act.L[0] + 0.02 : -0.12) + 0.1 * S(); return { t, p: feet([EDGE + (land ? 3.6 : 0.25), LINE + (land ? 0.98 : 0.8)]), v: [(land ? -0.9 : 0.5) + 1.2 * (S() - 0.3), 0.4 + S(), 1.6 + 1.3 * S()] as V3, r: 0.05 + 0.1 * S(), k: S() }; });
const stoneAt = (i: number, t: number): Now => (LOOSE[i] ? fallen(i, t) : { p: [0, -9, 0], go: [1, 0, 0], clip: 0, u: 0, gone: true }), fallen = (i: number, t: number): Now => {
  const s = STONES[i];
  let a = t - s.t, p: V3 = [...s.p], v: V3 = [...s.v];
  if (a < 0) return { p, go: [1, 0, 0], clip: 0, u: 0, gone: true };
  for (let k = 0; k < 6; k++) {
    // how long until it is on the ground again
    let e = 0.02;
    while (e < 2.5 && p[1] + v[1] * e - 0.5 * FALLS * e * e > stand(p[0] + v[0] * e, p[2] + v[2] * e) + s.r) e += 0.02;
    if (a < e || k === 5) { const u = Math.min(a, e); p = [p[0] + v[0] * u, p[1] + v[1] * u - 0.5 * FALLS * u * u, p[2] + v[2] * u]; break; }
    p = [p[0] + v[0] * e, stand(p[0] + v[0] * e, p[2] + v[2] * e) + s.r, p[2] + v[2] * e], (v = [v[0] * 0.62, Math.abs(v[1] - FALLS * e) * 0.3, v[2] * 0.66]), (a -= e);
  }
  const w = 7 * Math.min(t - s.t, 2) * (0.6 + s.k);
  return { p, go: [Math.cos(w), Math.sin(w), 0.3], up: [0, 0, 1], clip: 0, u: 0 };
},
  // (only those that go all the way down: none is left lying at a goat's feet)
  LOOSE = STONES.map((s, i) => fallen(i, s.t + 30).p[1] < 4);

// ---- The four, through from the right, and what lies on the hot stone before them.
const PATH = route([[13, -13.6], [8, -13.2], [2, -12.4], [-4, -11.8], [-10, -12.6], [-17, -15]]), WHO = [
  { back: 0, side: 0.1, coat: "#8a3a2a", head: "hood", staff: 1, size: 1 }, { back: 1.7, side: -0.5, coat: "#b08a3e", head: "hat", staff: 0, size: 0.97 }, { back: 3.1, side: 0.35, coat: "#41607c", head: "hood", staff: 0, size: 1.02 }, { back: 4.9, side: -0.15, coat: "#55694a", head: "hood", staff: 1, size: 0.99 }];
const manAt = (i: number, t: number) => { const s = 5.2 + 1.22 * t - WHO[i].back, p = PATH(Math.max(0.05, s), WHO[i].side), n = PATH(Math.max(0.05, s) + 0.3, WHO[i].side); return { p, turn: (Math.atan2(-(n[1] - p[1]), n[0] - p[0]) * 180) / Math.PI, s }; };
/** The hot rock before us, leaning so that we look on its back: how high it is, and how it falls off to its sides. */
const ROCK = { x: 2.62, z: -0.75, w: 1.5 }, HOT = (x: number, z: number) => {
  const a = n01(x * 0.9, z * 0.9, 41) - 0.5, b = n01(x * 3.1, z * 3.1, 42) - 0.5, c = n01(x * 9, z * 9, 43) - 0.5, up = 0.58 + 0.86 * (0.05 - z) + 0.05 * (x - 2.6) + 0.16 * a + 0.045 * b + 0.012 * c, crest = 1.74 - 0.16 * (x - 2.5) ** 2 + 0.16 * a + 0.05 * b,
    // (rounded over at the top, and gone at the back and the sides)
    k = 0.22, top = -k * Math.log(Math.exp(-up / k) + Math.exp(-crest / k)), back = (-1.62 + 0.25 * a - z) * 1.7, side = (Math.abs(x - ROCK.x) - ROCK.w + 0.5 * a + 0.12 * b - 0.18 * z + 0.1 * Math.sin(z * 4.3)) * 2.3;
  // (its sides broken in steps, as its beds lie)
  const down = Math.max(0, back) ** 1.15 + Math.max(0, side) ** 1.2;
  return top - down - 0.045 * Math.sin(down * 15) * smooth(0.05, 0.3, down);
};
/** A crack across it, and two smaller. */
const cracked = (x: number, z: number) => Math.min(Math.abs(z + 1.12 - 0.3 * (x - 2.9) - 0.12 * Math.sin(x * 5) - 0.05 * Math.sin(x * 13)), Math.abs(x - 3.15 - 0.5 * z + 0.06 * Math.sin(z * 9)) + 0.004) ;
const rock = () => {
  const m = new Mesh("solid", true), N = 140, M = 100, x0 = 0.2, x1 = 5.1, z0 = -2.7, z1 = 0.55, H = (x: number, z: number) => HOT(x, z) - 0.05 * smooth(0.03, 0, cracked(x, z)), ids: number[][] = [];
  for (let j = 0; j <= M; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => {
    const x = lerp(x0, x1, i / N), z = lerp(z0, z1, j / M), h = Math.max(-0.4, H(x, z)), e = 0.03, n = norm([H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)] as P3);
    // the bed it broke along lies bare; at its sides its layers show; old rock has a dark skin and spots of lichen
    let c = mix(mix(hex("#b27455"), hex("#c88f6e"), smooth(0.3, 0.7, n01(x * 1.3, z * 1.3, 44))), band(x * 0.4, h * 2.6, z * 0.4), smooth(0.75, 0.45, n[1]));
    c = mix(c, hex("#7c4c3c"), 0.5 * smooth(0.56, 0.74, n01(x * 2.2 + 5, z * 2.2, 45))); c = mix(c, hex("#b5aa92"), 0.34 * smooth(0.74, 0.82, n01(x * 7.5, z * 7.5, 46))); c = tone(mix(c, hex("#4a2a22"), 0.75 * smooth(0.035, 0.008, cracked(x, z))), 0.9 + 0.22 * n01(x * 11, z * 11, 47));
    return m.v([x, h, z], c, n);
  }));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  return m.done();
};
/** Two lizards on it. The big one: still, a look round, a dash, frozen in mid-stride, a dash over the top; later its head comes up again and it is back in its place. The other is
 * off a little after it, for good. */
const BASK = [
  basker({ way: way([[3.6, 0.6], [2.75, -0.18], [2.2, -0.62], [1.86, -1.0], [1.9, -1.5], [2.2, -2.0], [2.7, -2.2], [3.05, -1.9], [3.0, -1.5], [2.78, -1.16], [2.42, -0.98], [2.0, -0.88], [1.5, -0.8]], 1, 0.16), land: HOT, size: 0.6, dress: ["#478672", "#c9d4b4", "#d2a65e", "#1d2224"], from: 0, to: 16,
    s: [[0, 0.62, 0], [4.35, 0.62, 0], [4.55, 0.8, 1.5], [4.76, 1.09, 1.2], [4.94, 1.2, 0], [5.95, 1.2, 0], [6.15, 1.4, 1.6], [6.9, 2.5, 1.5], [7.3, 2.85, 0], [9.0, 2.85, 0], [10.4, 3.7, 0.4], [10.75, 3.8, 0], [11.9, 3.8, 0], [12.1, 3.98, 1.5], [12.5, 4.52, 1.0], [12.72, 4.66, 0], [16, 4.66, 0]],
    turn: [[0, 0.1, 0], [1.5, 0.1], [1.72, -0.5], [3.0, -0.46], [3.2, 0.42], [4.3, 0.4], [4.5, 0], [5.0, 0], [5.3, 0], [5.5, 0.5], [5.85, 0.45], [6.05, 0], [10.7, 0], [10.95, -0.5], [11.4, -0.45], [11.6, 0.35], [11.85, 0.2], [12.0, 0], [13.2, 0], [13.42, -0.45], [16, -0.4, 0]],
    raise: [[0, 0.015, 0], [1.5, 0.02], [1.75, 0.05], [3.0, 0.045], [3.2, 0.075], [4.3, 0.07], [4.6, 0.02], [5.0, 0.035], [5.4, 0.08], [5.9, 0.07], [6.1, 0.02], [10.6, 0.03], [11, 0.14], [11.8, 0.12], [12.1, 0.02], [13, 0.02], [13.4, 0.05], [16, 0.03, 0]] }),
  basker({ way: way([[2.0, -0.62], [2.72, -0.92], [3.1, -1.12], [3.5, -1.45], [4.0, -1.9], [4.6, -2.4]], 1, 0.16), land: HOT, size: 0.44, dress: ["#77806a", "#c6bd98", "#c08a5c", "#2b2622"], from: 0, to: 9, phase0: 0.62,
    s: [[0, 0.1, 0], [4.72, 0.1, 0], [4.9, 0.26, 1.5], [5.7, 1.4, 1.5], [6.3, 2.2, 1.2], [9, 4.2, 0]],
    turn: [[0, -0.2, 0], [2.3, -0.2], [2.5, 0.4], [4.0, 0.36], [4.2, -0.35], [4.65, -0.3], [4.85, 0], [9, 0, 0]], raise: [[0, 0.02, 0], [2.3, 0.02], [2.5, 0.05], [4.2, 0.07], [4.7, 0.05], [4.9, 0.02, 0]] }),
], PACE = [paced(0, 15.6, [[1.4, 1.9], [2.9, 3.4], [4.2, 5.7], [5.8, 7.3], [8.9, 13.6]], 36, 7), paced(0, 8.6, [[2.2, 2.7], [3.9, 6.4]], 36, 7)];
const lizardAt = (i: number, t: number): Now => ({ ...BASK[i].root(t), clip: 0, u: PACE[i].u(t), gone: i === 1 && t > 5.95 });
const UP = Array.from({ length: 4 }, (_, i) => ({ r: 11 + 4 * i, h: 25 + 4.6 * i, k: 0.6 + i * 1.7, w: 0.31 - 0.024 * i, size: SIZES.vulture * 1.55 }));
const soarAt = (i: number, t: number): Now => {
  const b = UP[i], a = b.k + b.w * t, p: V3 = [8 + b.r * Math.cos(a), b.h + 1.6 * Math.sin(a * 2 + i), -40 + b.r * 0.8 * Math.sin(a)], go = norm([-Math.sin(a), 0.03, 0.8 * Math.cos(a)]);
  // (banked into the turn; now and then one beats its wings)
  const flap = i === 1 ? smooth(4, 4.3, t) * smooth(6.2, 5.8, t) : i === 3 ? smooth(9.5, 9.8, t) * smooth(11.5, 11.1, t) : 0;
  return { p, go, up: norm([-0.26 * Math.cos(a), 1, -0.26 * Math.sin(a)]), clip: 0, u: t * 0.25 + b.k, to: flap ? [1, t * 1.1, flap] : undefined };
};

const camera = (t: number) => { const e = smooth(0, SECS, t), yaw = (lerp(-3.5, 5.5, smooth(1, 13, t)) * Math.PI) / 180, pitch = (lerp(10.5, 9.4, e) * Math.PI) / 180, at: V3 = [0.5 - 0.7 * e, 1.72 + 0.1 * e, 3.4 - 0.9 * e]; return { at, look: [at[0] + 20 * Math.sin(yaw) * Math.cos(pitch), at[1] + 20 * Math.sin(pitch), at[2] - 20 * Math.cos(yaw) * Math.cos(pitch)] as V3 }; };
const SAND = hex("#bd9678"), SILT = hex("#ad8468"), PALE = hex("#cbab90");

function flows(s: Cast) {
  const R = rng(3), tufts: Tuft[] = [];
  // dry grass, in a few clumps where the ground holds some water
  for (let i = 0; i < 30000 && tufts.length < 1100; i++) {
    const a = lerp(-0.95, 0.95, R()), r = Math.sqrt(lerp(9, 30 * 30, R())), x = Math.sin(a) * r, z = 3 - Math.cos(a) * r, h = s.ground(x, z);
    if (h > 1.6 || n01(x / 4.5, z / 4.5, 14) < 0.66 || (x > 0.4 && z > -3.2) || Math.abs(z + 12.6) < 1.3) continue;
    const c = tone(mix(hex("#b7a06c"), hex("#8c8a5c"), R()), 0.85 + 0.4 * R());
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.42 * (0.5 + R()), c: c.map((v) => v ** 2.2) as V3, plume: 0.4 * R() });
  }
  const pebble = () => { const m = new Mesh("solid"), p: V3[] = [[1, 0, 0], [-1, 0.1, 0], [0, 0.8, 0.2], [0.1, -0.8, 0], [0, 0.1, 0.9], [0.1, 0, -0.9]], c = hex("#b5785a"), f = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]; for (const [a, b, d] of f) { const n = norm([p[a][0] + p[b][0] + p[d][0], p[a][1] + p[b][1] + p[d][1], p[a][2] + p[b][2] + p[d][2]]); m.tri(m.v(p[a], c, n), m.v(p[b], c, n), m.v(p[d], c, n)); } const d = m.done(); return { p: [...d.positions], n: [...d.normals!], c: [...d.colors].map((v) => v ** 2.2), i: [...(d.indices ?? Array.from({ length: d.positions.length / 3 }, (_, i) => i))], flow: Array((d.positions.length / 3) * 2).fill(0) }; };
  return [
    grasses(tufts, { blades: 11, seg: 3, wide: 0.22, seed: 1, thick: 0.01 }),
    ...GOATS.map((k, n) => beasts({ clips: [{ poses: 26, loop: true }, { poses: ACT[n], loop: false }], make: (c, u) => beast(k.build, c ? k.act.pose(lerp(k.act.from, k.act.to, u)) : k.stride(u), k.detail), tints: k.tints, sizes: k.tints.map(() => k.size), at: (i, t) => goatAt(k, i, t), wet: [2, 7.6], pull: 0.7, swing: 0.6 })),
    ...IDLE.map((g, n) => beasts({ clips: [{ poses: STILL, loop: true }], make: (_c, u) => beast(g.build, g.pose(u * ROUND), 2), tints: [["#b8a493", "#f0e4d2", "#dcccb8"][n]], sizes: [g.size], at: (_i, t) => ({ ...g.root(t), clip: 0, u: t / ROUND }), wet: [2, 7.6], pull: 0.7, swing: 0.6 })),
    beasts({ clips: [{ poses: 1, loop: true }], make: pebble, tints: STONES.map(() => "#ffffff"), sizes: STONES.map((q) => q.r * 1.5), at: stoneAt, smear: 0.4, swing: 0 }),
    ...BASK.map((l, n) => beasts({ clips: [{ poses: PACE[n].poses, loop: false }], make: (_c, u) => l.pose(PACE[n].t(u), 2), tints: ["#ffffff"], sizes: [l.size], at: (_i, t) => lizardAt(n, t), front: 0.42, rear: -1.1, middle: 0.12, head: 0.24, wet: [1.8, 10], pull: 0.25, swing: 0, open: true })),
    beasts({ clips: SOARER, make: vulture(1), tints: UP.map(() => "#ffffff"), sizes: UP.map((b) => b.size), at: soarAt, thin: true, shadow: false, smear: 0, swing: 0, middle: 0.1 }),
    // what their weight knocks out of the rock: most where they come down, less where they push off
    knocks({ hits: GOATS.flatMap((k) => k.T.flatMap((T) => [...k.act.L.map((l, i) => ({ t: T + l, s: PERCHES[i], hard: 1, go: 1.6 })), ...k.act.L.map((l, i) => ({ t: T + l + 0.17, s: PERCHES[i] + 0.05, hard: 0.6, go: 1.0 })), ...k.act.O.map((q, i) => ({ t: T + q - 0.05, s: i ? PERCHES[i - 1] + 0.05 : -0.55 - 0.24 * k.size, hard: 0.7, go: -2.4 }))].map((h) => { const [x, z] = LEDGE.at(h.s), [gx, gz] = LEDGE.go(h.s); return { at: [x, stand(x, z), z] as V3, t: h.t, go: [gx * h.go, gz * h.go] as [number, number], hard: h.hard * (0.45 + 0.45 * k.size) }; }))), colour: "#e0b48e", size: 0.42, strength: 0.42 }),
    dust({ n: 4, at: (i, t) => { const m = manAt(i, t); return { p: [m.p[0], y(...m.p) - 0.1, m.p[1]], go: [Math.cos((m.turn * Math.PI) / 180), 0, -Math.sin((m.turn * Math.PI) / 180)] }; }, colour: "#d2ab86", reach: 60, strength: 0.16, size: 0.32, life: 1.6, every: 0.3 }),
    chaff({ n: 70, at: [-2, 0.1, -10], box: [16, 1.6, 12], colour: "#dcbc8c", size: 0.022 }),
  ];
}

const scene: Stage = {
  name: "The dry canyon",
  camera: { ...camera(0), fov: 47 },
  sun: { az: 128, el: 47, color: "#fff0d6", power: 4.7, reach: 54, centre: [4, 8, -30] },
  sky: { top: "#2c6cae", low: "#bfd6dc", glow: "#fff4dc", glowPower: 0.25, clouds: 0.26, cloudColor: "#ffffff", cloudShade: "#cfdbe4" },
  ambient: { sky: "#8fa9de", ground: "#c08a6c", power: 2.1 },
  air: { color: "#dcc4b4", glow: "#f6e4c8", density: 0.0025, base: 0, fall: 90, start: 16, sky: 0.05 },
  ground: { y, far: 700, grain: 0.7, fine: [14, 120, 0.22], beds: { colours: BEDS, thick: BED, from: 0.3, reach: 420, wild: true },
    colour: (x, z, h, sl) => { const c = mix(mix(SAND, SILT, smooth(0.35, 0.65, n01(x / 6, z / 9, 21))), PALE, 0.7 * smooth(0.55, 0.8, n01(x / 3, z / 5, 22))); return h > 0.7 ? mix(mix(c, band(x, h, z), 0.75), hex("#a08a68"), 0.35 * smooth(0.5, 0.75, n01(x / 5, z / 5, 23)) * smooth(0.6, 0.3, sl)) : c; } },
  bloom: 0.8,
  ao: 1.1,
  grade: { exposure: 1.0, saturation: 1.05, contrast: 1.1, shadows: "#e2e4ff", lights: "#fff6e4", vignette: 0.28 },
  build(s) {
    const R = rng(6);
    s.add(rock(), { tag: "rocks" });
    s.add(pillar(PILLAR, 1), { tag: "rocks" }), s.add(pillar(SECOND, 2), { tag: "rocks" });
    s.add(arch([0, -4, -70], [43, -3, -66], 37, 6.4, 3.4), { tag: "arch" });
    for (const [n, x, z, k] of [["outcrop-sandstone", -6.8, -6.2, 0.55], ["boulder-sandstone", -4.4, -7.8, 0.9], ["rubble-sandstone", -8.2, -16.5, 1.4], ["erratic-sandstone", 21.5, -16.5, 0.8], ["rubble-sandstone", 2.6, -21, 1.3], ["rubble-sandstone", 10.4, -22.5, 1.0], ["slab-sandstone", 0.6, -5.4, 0.8]] as const) s.add([MODELS[`painted-${n}`](Math.round(x * 9 + 200), { detail: 2 })].flat(), { at: [x, y(x, z) - 0.05, z], scale: k, turn: R() * 360, tint: "#e2a78c", tag: "rocks" });
    // a bent old tree on the nose's shelf, another on the right, dry shrubs below
    for (const [n, x, z, h, sc] of [["juniper", -8.6, face(-8.6) - 6.6, 4.4, 1], ["juniper", 19.6, front(19.6) - 8.6, 4.2, 1], ["juniper", -19, face(-19) - 6.8, 5, 1]] as const) { const T = MODELS[`painted-${n}`]; if (T) for (const m of [T(Math.round(x * 5 + 90), { h, detail: 2 })].flat()) s.add(m, { at: [x, y(x, z) - 0.15, z], scale: sc, lean: [0, -8], tree: { moss: 0 }, tag: "trees" }); }
    for (let i = 0, n = 0; i < 4000 && n < 20; i++) {
      const x = lerp(-22, 20, R()), z = lerp(-5, -40, R()), h = y(x, z);
      if (h > 2.4 || Math.abs(z + 12.6) < 1.6 || n01(x / 5, z / 5, 31) < 0.5 || Math.hypot(x - 2.5, z + 1.5) < 2.4) continue;
      const T = MODELS[["painted-sage", "painted-brittlebush", "painted-saltbush", "painted-rosette", "painted-rabbitbrush"][n % 5]];
      for (const m of [T(i, { detail: 2 })].flat()) s.add(m, { at: [x, h - 0.05, z], turn: R() * 360, tag: "shrubs" });
      n++;
    }
  },
  flows,
  moving(s, t) {
    WHO.forEach((w, i) => { const m = manAt(i, t); s.model("walker", 1 + i, { detail: 1, gait: "walk", phase: (((m.s / w.size) % 1) + 1) % 1, cloak: 1, pack: 1, lantern: 0, scarf: i % 2, coat: w.coat, head: w.head, staff: w.staff, look: i === 1 ? 0.5 : 0.1 }, { x: m.p[0], z: m.p[1], turn: m.turn, scale: w.size, tag: "party" }); });
  },
  film: { secs: SECS, camera, clock, wind: 0.42, blow: [-0.86, -0.5] },
};
export default scene;
