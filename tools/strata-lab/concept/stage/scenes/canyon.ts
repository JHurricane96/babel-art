// A dry canyon on an ordinary afternoon. Red and cream rock in bands, a high hard sun, half the floor in violet shade. A string of wild
// goats goes along a ledge and, one after another, over a gap to a pillar and on to the other wall; stones rattle down; below them the four
// walk through; lizards on a hot stone bob, and are off as they come; vultures turn over all of it. Nothing here is rare.
// The camera stands on the canyon's floor and looks up it (-z).
import type { Cast, Stage, V3 } from "../stage";
import { beasts, type Now } from "../beasts";
import { chaff, dust, grasses, type Tuft } from "../flow";
import { LIZARD, SIZES, SOARER, WILD, goat, lizard, vulture } from "../wild";
import { route } from "./storm";
import { MODELS } from "../../models/index";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 as P3 } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 7000, z + 7000, k), TAU = Math.PI * 2;

// ---- The rock. W1, a wall across the left that ends in a nose; a pillar; W2, the wall on the right; more of them behind.
const face = (x: number) => -20.5 - 0.16 * (x + 10) - 2.2 * Math.sin(x / 7.5 + 0.6) - 1.0 * Math.sin(x / 3.1);
const PILLAR: V3 = [7.6, 7.5, -25.6], SECOND: V3 = [13.2, 6.9, -27.2], NOSE = 3.4;
/** Where the right wall stands, at a depth. */
const wall = (z: number) => 19.4 - 0.05 * (z + 24) + 1.6 * Math.sin(z / 9) + 7 * smooth(-32, -62, z);
/** How the rock steps up, `s` metres into it: scree, a cliff, the goats' ledge, a cliff, a shelf, the top. */
const steps = (s: number, high: number) => 1.5 * smooth(-5.5, -0.4, s) + 5.9 * smooth(-0.5, 0.9, s) + 0.25 * smooth(0.9, 3.4, s) + 8.4 * smooth(3.5, 5.2, s) + 0.8 * smooth(5.2, 8.6, s) + (high - 16) * smooth(8.6, 11.4, s) + 5 * smooth(12, 30, s);
const y = (x: number, z: number): number => {
  const a = n01(x / 9, z / 9, 1) - 0.5, b = n01(x / 2.6, z / 2.6, 2) - 0.5, r = Math.hypot(x, z);
  let g = 0.32 * a + 0.1 * b + 0.05 * Math.sin((z + 0.5 * x) * 2.4 + 5 * a) * smooth(26, 8, r) + 0.02 * Math.max(0, Math.abs(x) - 8);
  // the slab the lizards lie on
  g = Math.max(g, lerp(-0.4, 1.0 + 0.05 * b, smooth(1.3, 0.8, Math.hypot((x - 2.55) / 1.45, (z + 1.5) / 0.95) + 0.22 * a + 0.1 * b)));
  const wob = 2.4 * a + 0.9 * b, s1 = Math.min(face(x) - z, (NOSE - x) * 1.15 + 0.6 * b, 60) + wob * smooth(-26, -8, x) * 0.6 + 0.35 * b;
  if (s1 > -6) g = Math.max(g, steps(s1, 27 + 0.35 * Math.max(0, -x - 6) + 6 * (n01(x / 13, 3, 4) - 0.5)));
  for (const [k, q] of [PILLAR, SECOND].entries()) { const p = Math.hypot(x - q[0], (z - q[2]) * 0.92) + 0.5 * b, s3 = (k ? 1.6 : 1.95) - p; if (s3 > -6) g = Math.max(g, 1.3 * smooth(-4.5, -0.3, s3) + (q[1] - 1.4) * smooth(-0.35, 0.35, s3) + 0.12 * b); }
  // the right wall draws nearer to the middle as it goes back; low near us, high farther on
  const s2 = Math.min(x - wall(z), (-15 - z) * 0.7 + 4) + 0.35 * b, tall = lerp(17, 34, smooth(-26, -44, z));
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
/** An arch of rock from foot to foot, `up` metres high in the middle. */
function arch(a: V3, b: V3, up: number, r0: number, r1: number) {
  const m = new Mesh("solid", true), N = 46, S = 22, rows: number[][] = [], at = (t: number): V3 => { const k = Math.sin(Math.PI * t) ** 0.56; return [lerp(a[0], b[0], t) + 0.5 * Math.sin(t * 7), lerp(a[1], b[1], t) + up * k, lerp(a[2], b[2], t) + 1.4 * Math.sin(t * 5)]; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = at(t), d = norm(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01)))), side: V3 = norm([-d[2], 0, d[0]]), o: V3 = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]], r = lerp(r0, r1, Math.sin(Math.PI * t) ** 0.8);
    rows.push(Array.from({ length: S }, (_, k) => { const w = (k / S) * TAU, q = r * (0.82 + 0.42 * n01(i * 0.32 + 3, Math.cos(w) * 1.6 + Math.sin(w) * 2.3 + 9, 12)), v: V3 = [p[0] + (side[0] * Math.cos(w) * 1.15 + o[0] * Math.sin(w)) * q, p[1] + (side[1] * Math.cos(w) * 1.15 + o[1] * Math.sin(w)) * q, p[2] + (side[2] * Math.cos(w) * 1.15 + o[2] * Math.sin(w)) * q]; return m.v(v, band(...v), norm([side[0] * Math.cos(w) + o[0] * Math.sin(w), side[1] * Math.cos(w) + o[1] * Math.sin(w), side[2] * Math.cos(w) + o[2] * Math.sin(w)])); }));
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) m.quad(rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % S], rows[i][(k + 1) % S]);
  return m.done();
}

// ---- The goats: along the ledge, over to the pillar, over to the right wall, and on.
const SECS = 18, clock = (t: number) => 0.85 * t, NG = 9;
const LEDGE = route([[-34, -4], [-26, -3], [-19, -2], [-12, -1], [-6, 0], [-1, 0], [2.0, 0]].map(([x]) => [x, face(x) - 2.35] as [number, number])),
  LONG = (() => { let s = 0; while (LEDGE(s, 0)[0] < 1.95 && s < 80) s += 0.05; return s; })(),
  LEAVE: [number, number] = LEDGE(LONG, 0), ON: [number, number] = [PILLAR[0] - 0.75, PILLAR[2] + 0.1], OFF: [number, number] = [PILLAR[0] + 0.85, PILLAR[2] - 0.1],
  ON2: [number, number] = [SECOND[0] - 0.55, SECOND[2] + 0.05], OFF2: [number, number] = [SECOND[0] + 0.6, SECOND[2] - 0.1],
  FAR = route([-25.6, -28.5, -31.5, -35, -39, -43, -48].map((z) => [wall(z) + 2.1, z] as [number, number]));
const G = rng(5), EACH = Array.from({ length: NG }, (_, i) => ({ size: i === 5 ? SIZES.kid : SIZES.goat * (0.92 + 0.16 * G()), k: G(), t: 1.15 + 1.34 * i + 0.2 * G() + (i > 5 ? 1.7 : 0), wait: i === 5 ? 1.7 : 0.12, v: 1.75 }));
/** Between two places on the rock, up and over. */
const over = (a: V3, b: V3, u: number, h: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + h * 4 * u * (1 - u), lerp(a[2], b[2], u)];
const feet = (p: [number, number]): V3 => [p[0], y(...p), p[1]], toward = (a: V3, b: V3): V3 => norm([b[0] - a[0], 0, b[2] - a[2]]);
const LEAP = 0.72;
const goatAt = (i: number, t: number): Now => {
  const g = EACH[i], jump = g.t + g.wait, A = feet(LEAVE), B = feet(ON), C = feet(OFF), C2 = feet(ON2), D2 = feet(OFF2), D = feet(FAR(0.4, 0)), rest = 0.36, up = jump + LEAP + rest, last = up + LEAP + 0.3, step = 1.05 * g.size;
  if (t < g.t) {
    // (behind the kid they wait their turn, nose to tail)
    const s = LONG - g.v * (g.t - t), q = LEDGE(clamp(s, 0, LONG), 0.35 * Math.sin(i * 2.1)), n = LEDGE(clamp(s + 0.5, 0, LONG + 0.5), 0.35 * Math.sin(i * 2.1)), a = feet(q), b = feet(n);
    return { p: a, go: norm([b[0] - a[0], 0.5 * (b[1] - a[1]), b[2] - a[2]]), clip: 2, u: g.k + s / step, gone: s < 0.4 };
  }
  if (t < jump) return { p: A, go: toward(A, B), clip: 2, u: g.k + LONG / step, to: [3, 0.35 * (t - g.t) + g.k, smooth(0, 0.25, t - g.t) * smooth(0, 0.2, jump - t)] };
  if (t < jump + LEAP) { const u = (t - jump) / LEAP; return { p: over(A, B, u, 1.05), go: toward(A, B), clip: 1, u: 0.08 + 0.92 * u }; }
  if (t < up) { const e = (t - jump - LEAP) / rest, p: [number, number] = [lerp(ON[0], OFF[0], e), lerp(ON[1], OFF[1], e)]; return { p: feet(p), go: toward(B, C2), clip: 1, u: 1, to: [0, 0.1 + 0.55 * e, smooth(0, 0.3, e)] }; }
  if (t < up + LEAP) { const u = (t - up) / LEAP; return { p: over(C, C2, u, 1.1), go: toward(C, C2), clip: 1, u: 0.08 + 0.92 * u }; }
  if (t < last) { const e = (t - up - LEAP) / 0.3, p: [number, number] = [lerp(ON2[0], OFF2[0], e), lerp(ON2[1], OFF2[1], e)]; return { p: feet(p), go: toward(C2, D), clip: 1, u: 1, to: [0, 0.1 + 0.45 * e, smooth(0, 0.3, e)] }; }
  if (t < last + LEAP) { const u = (t - last) / LEAP; return { p: over(D2, D, u, 1.2), go: toward(D2, D), clip: 1, u: 0.08 + 0.92 * u }; }
  const s = 0.4 + 2.1 * (t - last - LEAP), q = FAR(s, 0), n = FAR(s + 0.5, 0), a = feet(q), b = feet(n);
  return { p: a, go: norm([b[0] - a[0], 0.5 * (b[1] - a[1]), b[2] - a[2]]), clip: 2, u: g.k + s / step, gone: s > 24 };
};
/** One old one stands on the point above them the whole time, against the sky; two more feed on the scree. */
const IDLE: { at: [number, number]; go: V3; clip: number; k: number }[] = [{ at: [-2.9, face(-2.9) - 7.0], go: [0.93, 0, 0.36], clip: 3, k: 0.1 }, { at: [-9.5, face(-9.5) + 2.6], go: [-0.8, 0, 0.6], clip: 4, k: 0.4 }, { at: [-12.6, face(-12.6) + 3.4], go: [0.9, 0, 0.35], clip: 4, k: 0.8 }];
const idleAt = (i: number, t: number): Now => { const g = IDLE[i], look = g.clip === 4 ? smooth(3 + i, 3.6 + i, t) * smooth(6.5 + i, 5.9 + i, t) : 0; return { p: feet(g.at), go: g.go, clip: g.clip, u: g.k + t * 0.22, to: look > 0 ? [3, 0.3 + t * 0.1, look] : undefined }; };

// ---- Stones their feet send down: each falls, strikes the cliff's foot, and hops on.
const S = rng(8), STONES = Array.from({ length: 26 }, (_, i) => { const g = EACH[i % NG], land = i % 3 === 2, t = g.t + g.wait + (land ? LEAP : 0) + 0.12 * S(); return { t, p: feet(land ? ON : LEAVE), v: [(land ? -0.6 : 0.5) + 1.2 * (S() - 0.3), 0.4 + S(), 1.1 + 1.3 * S()] as V3, r: 0.05 + 0.1 * S(), k: S() }; });
const stoneAt = (i: number, t: number): Now => {
  const s = STONES[i];
  let a = t - s.t, p: V3 = [...s.p], v: V3 = [...s.v];
  if (a < 0 || a > 5) return { p, go: [1, 0, 0], clip: 0, u: 0, gone: true };
  for (let k = 0; k < 6; k++) {
    // how long until it is on the ground again
    let e = 0.02;
    while (e < 2.5 && p[1] + v[1] * e - 4.9 * e * e > y(p[0] + v[0] * e, p[2] + v[2] * e) + s.r) e += 0.02;
    if (a < e || k === 5) { const u = Math.min(a, e); p = [p[0] + v[0] * u, p[1] + v[1] * u - 4.9 * u * u, p[2] + v[2] * u]; break; }
    p = [p[0] + v[0] * e, y(p[0] + v[0] * e, p[2] + v[2] * e) + s.r, p[2] + v[2] * e], (v = [v[0] * 0.62, Math.abs(v[1] - 9.8 * e) * 0.3, v[2] * 0.66]), (a -= e);
  }
  const w = 7 * Math.min(t - s.t, 2) * (0.6 + s.k);
  return { p, go: [Math.cos(w), Math.sin(w), 0.3], up: [0, 0, 1], clip: 0, u: 0 };
};

// ---- The four, through from the right, and what lies on the hot stone before them.
const PATH = route([[13, -13.6], [8, -13.2], [2, -12.4], [-4, -11.8], [-10, -12.6], [-17, -15]]), WHO = [
  { back: 0, side: 0.1, coat: "#8a3a2a", head: "hood", staff: 1, size: 1 }, { back: 1.7, side: -0.5, coat: "#b08a3e", head: "hat", staff: 0, size: 0.97 }, { back: 3.1, side: 0.35, coat: "#41607c", head: "hood", staff: 0, size: 1.02 }, { back: 4.9, side: -0.15, coat: "#55694a", head: "hood", staff: 1, size: 0.99 }];
const manAt = (i: number, t: number) => { const s = 5.2 + 1.22 * t - WHO[i].back, p = PATH(Math.max(0.05, s), WHO[i].side), n = PATH(Math.max(0.05, s) + 0.3, WHO[i].side); return { p, turn: (Math.atan2(-(n[1] - p[1]), n[0] - p[0]) * 180) / Math.PI, s }; };
/** Lizards: where each lies, when it goes, and by what way over the stone. */
const LIE = [{ way: route([[2.0, -1.15], [2.45, -1.75], [3.0, -2.15], [3.6, -2.6], [4.4, -3.6]]), off: 5.6, k: 0.1, turn: [-0.35, 0, 0.6] as V3 }, { way: route([[3.05, -1.2], [2.5, -1.5], [1.9, -2.0], [1.3, -2.7], [0.3, -3.6]]), off: 7.9, k: 0.55, turn: [-0.9, 0, 0.25] as V3 }];
const lizardAt = (i: number, t: number): Now => {
  const l = LIE[i], a = Math.max(0, t - l.off), s = 0.02 + 3.6 * a * smooth(0, 0.25, a), q = l.way(s, 0), n = l.way(s + 0.12, 0), p = feet(q), e = feet(n), run = smooth(0, 0.12, a), go = norm([e[0] - p[0], e[1] - p[1], e[2] - p[2]]);
  return { p, go: a > 0 ? norm([lerp(l.turn[0], go[0], run), lerp(0, go[1], run), lerp(l.turn[2], go[2], run)]) : l.turn, clip: a > 0 ? 0 : 1, u: a > 0 ? s / 0.42 : l.k + t * 0.42, gone: s > 4.4 };
};
const UP = Array.from({ length: 5 }, (_, i) => ({ r: 13 + 4.5 * i, h: 27 + 5.2 * i, k: i * 1.7, w: 0.3 - 0.022 * i, size: SIZES.vulture * 1.5 * (1 - 0.03 * i) }));
const soarAt = (i: number, t: number): Now => {
  const b = UP[i], a = b.k + b.w * t, p: V3 = [10 + b.r * Math.cos(a), b.h + 9 + 1.6 * Math.sin(a * 2 + i), -52 + b.r * 0.8 * Math.sin(a)], go = norm([-Math.sin(a), 0.03, 0.8 * Math.cos(a)]);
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
    if (h > 1.6 || n01(x / 4.5, z / 4.5, 14) < 0.66 || Math.hypot(x - 2.5, z + 1.5) < 2 || Math.abs(z + 12.6) < 1.3) continue;
    const c = tone(mix(hex("#b7a06c"), hex("#8c8a5c"), R()), 0.85 + 0.4 * R());
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.42 * (0.5 + R()), c: c.map((v) => v ** 2.2) as V3, plume: 0.4 * R() });
  }
  const pebble = () => { const m = new Mesh("solid"), p: V3[] = [[1, 0, 0], [-1, 0.1, 0], [0, 0.8, 0.2], [0.1, -0.8, 0], [0, 0.1, 0.9], [0.1, 0, -0.9]], c = hex("#b5785a"), f = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]; for (const [a, b, d] of f) { const n = norm([p[a][0] + p[b][0] + p[d][0], p[a][1] + p[b][1] + p[d][1], p[a][2] + p[b][2] + p[d][2]]); m.tri(m.v(p[a], c, n), m.v(p[b], c, n), m.v(p[d], c, n)); } const d = m.done(); return { p: [...d.positions], n: [...d.normals!], c: [...d.colors].map((v) => v ** 2.2), i: [...(d.indices ?? Array.from({ length: d.positions.length / 3 }, (_, i) => i))], flow: Array((d.positions.length / 3) * 2).fill(0) }; };
  return [
    grasses(tufts, { blades: 11, seg: 3, wide: 0.22, seed: 1, thick: 0.01 }),
    beasts({ clips: WILD, make: goat(2), tints: EACH.map((_, i) => ["#ffffff", "#e8d8c4", "#cdbba8", "#f2e6d4"][i % 4]), sizes: EACH.map((e) => e.size), at: goatAt }),
    beasts({ clips: WILD, make: goat(2), tints: ["#b8a493", "#f0e4d2", "#dcccb8"], sizes: [1.5, 1.2, 1.1], at: idleAt }),
    beasts({ clips: [{ poses: 1, loop: true }], make: pebble, tints: STONES.map(() => "#ffffff"), sizes: STONES.map((q) => q.r * 1.5), at: stoneAt, smear: 0.4, swing: 0 }),
    beasts({ clips: LIZARD, make: lizard(2), tints: ["#ffffff", "#e6d2b4"], sizes: [SIZES.lizard * 1.5, SIZES.lizard * 1.35], at: lizardAt, front: 0.6, rear: -1.1, middle: 0.12, head: 0.36 }),
    beasts({ clips: SOARER, make: vulture(1), tints: UP.map(() => "#ffffff"), sizes: UP.map((b) => b.size), at: soarAt, thin: true, smear: 0, swing: 0, middle: 0.1 }),
    dust({ n: 4, at: (i, t) => { const m = manAt(i, t); return { p: [m.p[0], y(...m.p) - 0.1, m.p[1]], go: [Math.cos((m.turn * Math.PI) / 180), 0, -Math.sin((m.turn * Math.PI) / 180)] }; }, colour: "#d2ab86", reach: 60, strength: 0.16, size: 0.32, life: 1.6, every: 0.3 }),
    chaff({ n: 70, at: [-2, 0.1, -10], box: [16, 1.6, 12], colour: "#dcbc8c", size: 0.022 }),
  ];
}

const scene: Stage = {
  name: "The dry canyon",
  camera: { ...camera(0), fov: 47 },
  sun: { az: 128, el: 47, color: "#fff0d6", power: 4.7, reach: 44, centre: [2, 6, -22] },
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
    s.add(arch([0, -4, -70], [43, -3, -66], 37, 6.4, 3.4), { tag: "arch" });
    for (const [n, x, z, k] of [["outcrop-sandstone", -6.8, -6.2, 0.55], ["boulder-sandstone", -4.4, -7.8, 0.9], ["rubble-sandstone", -8.2, -16.5, 1.4], ["erratic-sandstone", 16.6, -18.6, 0.8], ["rubble-sandstone", 2.6, -21, 1.3], ["boulder-sandstone", 11.6, -9.5, 1.1], ["rubble-sandstone", 10.4, -22.5, 1.0], ["slab-sandstone", 0.6, -5.4, 0.8]] as const) s.add([MODELS[`painted-${n}`](Math.round(x * 9 + 200), { detail: 2 })].flat(), { at: [x, y(x, z) - 0.05, z], scale: k, turn: R() * 360, tint: "#e2a78c", tag: "rocks" });
    // a bent old tree on the nose's shelf, another on the right, dry shrubs below
    for (const [n, x, z, h, sc] of [["juniper", -8.6, face(-8.6) - 6.6, 4.4, 1], ["juniper", 21.6, -22, 4.2, 1], ["juniper", -19, face(-19) - 6.8, 5, 1]] as const) { const T = MODELS[`painted-${n}`]; if (T) for (const m of [T(Math.round(x * 5 + 90), { h, detail: 2 })].flat()) s.add(m, { at: [x, y(x, z) - 0.15, z], scale: sc, lean: [0, -8], tree: { moss: 0 }, tag: "trees" }); }
    for (let i = 0, n = 0; i < 4000 && n < 20; i++) {
      const x = lerp(-22, 20, R()), z = lerp(-5, -40, R()), h = y(x, z);
      if (h > 2.4 || Math.abs(z + 12.6) < 1.6 || n01(x / 5, z / 5, 31) < 0.5 || Math.hypot(x - 2.5, z + 1.5) < 2.4) continue;
      const T = MODELS[["painted-sage", "painted-creosote", "painted-saltbush", "painted-rosette", "painted-rabbitbrush"][n % 5]];
      for (const m of [T(i, { detail: 2 })].flat()) s.add(m, { at: [x, h - 0.05, z], turn: R() * 360, tag: "shrubs" });
      n++;
    }
  },
  flows,
  moving(s, t) {
    WHO.forEach((w, i) => { const m = manAt(i, t); s.model("walker", 1 + i, { detail: 1, gait: "walk", phase: (((m.s / 1.18) % 1) + 1) % 1, cloak: 1, pack: 1, lantern: 0, scarf: i % 2, coat: w.coat, head: w.head, staff: w.staff, look: i === 1 ? 0.5 : 0.1 }, { x: m.p[0], z: m.p[1], turn: m.turn, scale: w.size, tag: "party" }); });
  },
  film: { secs: SECS, camera, clock, wind: 0.42, blow: [-0.86, -0.5] },
};
export default scene;
