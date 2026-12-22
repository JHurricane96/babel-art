// A brook in a summer wood on an ordinary morning, and all that lives by it. The water comes down a mossy step into a pool; bluebells
// stand in drifts under young beeches; fish leap at the step. Rabbits feed on the bank, a hind and her fawn drink farther up, a squirrel
// goes over the brook by a fallen tree and up a trunk. Then a fox comes along the other bank, and everything that can run runs. It
// looks at the leaping fish; the wood is quiet again. Nothing here is rare.
// The camera stands in the shallows below the pool and looks up the brook (-z).
import type { Cast, Stage, V3 } from "../stage";
import { beasts, type Now } from "../beasts";
import { grasses, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { falling, type Shed } from "../leaves";
import { dressed } from "../trees";
import { fall, mist, spray, wakes, type Hit } from "../river";
import { FISH, SIZES, WILD, fish, fox, hind, rabbit, squirrel } from "../wild";
import { route } from "./storm";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { leaf } from "../kit";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k);
// ---- The land: a little valley with the brook down its middle, in two levels.
const STEP = -11.6, UP = 1.05, mid = (z: number) => -0.6 + 1.7 * Math.sin(z / 9.5 + 0.7) * smooth(-9, -18, z) - 1.0 * smooth(-4, 3, z), half = (z: number) => lerp(2.3, 4.0, smooth(-13, -9, z)) + 1.0 * smooth(-3, 3, z) + 0.35 * Math.sin(z * 0.9);
const above = (z: number) => smooth(STEP + 0.35, STEP - 0.35, z);
const LEVEL = (z: number) => (z < STEP ? UP : 0);
const y = (x: number, z: number): number => {
  const c = mid(z), d = Math.abs(x - c) - half(z), right = x > c, a = n01(x / 4.5, z / 4.5, 1) - 0.5, b = n01(x / 1.4, z / 1.4, 2) - 0.5, base = UP * above(z + 0.5 * b);
  const bed = base - lerp(0.34, 0.75, smooth(-3, -8, z) * (1 - above(z))) * smooth(0.3, -1.4, d) + 0.12 * b;
  // the right bank is steep and then a gentle rise; the left one low
  const bank = base * smooth(4, 0, d) + (right ? 0.75 * smooth(-0.2, 1.3, d) + 0.17 * Math.max(0, d - 0.6) + 0.8 * smooth(4, 8, d) : 0.42 * smooth(-0.2, 1.2, d) + 0.1 * Math.max(0, d - 0.5)) + 1.0 * smooth(-10, -16, z) * smooth(0, 4, d) + 0.55 * a * smooth(0.5, 3, d) + 0.14 * b;
  return lerp(bed, bank, smooth(-0.35, 0.35, d));
};
/** The fallen tree: from the left bank over the brook, above the step, to the great beech on the right. */
const LOG: [V3, V3] = [[-7.4, 1.72, -13.7], [5.2, 2.5, -14.7]], onLog = (u: number): V3 => [lerp(LOG[0][0], LOG[1][0], u), lerp(LOG[0][1], LOG[1][1], u) - 0.12 * Math.sin(3.14 * u) + lerp(0.36, 0.27, u), lerp(LOG[0][2], LOG[1][2], u)];
const BEECH: V3 = [6.9, 0, -14.9], TRUNK = 0.82;
const TREES: { kind: string; x: number; z: number; h: number; seed: number }[] = [
  { kind: "beech", x: BEECH[0], z: BEECH[2], h: 25, seed: 0 }, { kind: "beech", x: -13.4, z: -13.0, h: 24, seed: 3 }, { kind: "birch", x: -8.2, z: -20.5, h: 18, seed: 2 }, { kind: "birch", x: -9.3, z: -21.8, h: 15, seed: 7 }, { kind: "beech", x: 2.0, z: -30, h: 26, seed: 4 }, { kind: "beech", x: 13.5, z: -24, h: 24, seed: 1 }, { kind: "birch", x: 12.6, z: -10.8, h: 17, seed: 9 }];
{
  const R = rng(14);
  for (let i = 0; i < 6000 && TREES.length < 58; i++) { const z = -27 - 95 * R(), x = (R() - 0.5) * 1.9 * (14 - z); if (Math.abs(x - mid(z)) < 5.5 || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 8.5 + 6 * n01(x / 20, z / 20, 3))) continue; const k = n01(x / 26, z / 26, 4); TREES.push({ kind: k < 0.6 ? "beech" : k < 0.75 ? "birch" : "oak", x, z, h: 19 + 8 * R(), seed: i }); }
}
const inWay = (x: number, z: number) => TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 1.1);

// ---- When: quiet, the squirrel, the fox, the flight, quiet.
const SECS = 20, clock = (t: number) => 0.85 * t, FOX_AT = 8.0; // (the second of the world at which the rabbits see it)

// ---- Rabbits. Each feeds in its own place, sits up when it hears something, and goes for the holes under the beech.
const HOLE: [number, number] = [8.6, -11.6];
const RABBITS = ([[3.9, -4.6, 0.2, 0], [5.3, -6.3, 2.6, 0.18], [4.5, -8.2, 3.6, 0.42], [6.6, -8.6, 1.2, 0.3], [3.6, -9.7, 4.4, 0.62]] as const).map(([x, z, face, late], i) => ({ x, z, face, k: i * 0.31, late, size: SIZES.rabbit * (i === 3 ? 0.68 : 1), way: route([[x, z], [lerp(x, HOLE[0], 0.3) + (i % 2 ? 0.7 : -0.3), lerp(z, HOLE[1], 0.34) + 0.5], [lerp(x, HOLE[0], 0.7) + (i % 2 ? -0.3 : 0.6), lerp(z, HOLE[1], 0.68)], HOLE, [HOLE[0] + 1.6, HOLE[1] - 1.5]]) }));
const set = (x: number, z: number): V3 => [x, y(x, z), z], rise = (a: V3, b: V3): V3 => norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
/** The first two play: one after the other round a ring, now and then. */
const rabbitAt = (i: number, t: number): Now => {
  const r = RABBITS[i], hear = FOX_AT - 0.75 + r.late * 0.5, bolt = FOX_AT + r.late;
  if (t >= bolt) {
    const a = t - bolt, s = 0.04 + 6.6 * (a - 0.22 * (1 - Math.exp(-a / 0.22))), p = r.way(s, 0), n = r.way(s + 0.2, 0), u = s / (3.4 * r.size) + 0.1;
    return { p: set(...p), go: rise(set(...p), set(...n)), clip: 0, u, gone: Math.hypot(p[0] - HOLE[0], p[1] - HOLE[1]) < 0.35 || s > 11 };
  }
  // hop, and feed, and hop
  const beat = 2.6 + 0.4 * i, n = Math.floor(t / beat + r.k), f = (t / beat + r.k) % 1, hop = clamp((f - 0.72) / 0.28), turn = r.face + 0.9 * Math.sin(n * 2.4 + i), next = r.face + 0.9 * Math.sin((n + 1) * 2.4 + i), at = (m: number): [number, number] => { let [x, z] = [r.x, r.z]; for (let k = Math.floor(r.k); k < m; k++) { const a = r.face + 0.9 * Math.sin(k * 2.4 + i); (x += 0.42 * Math.cos(a)), (z -= 0.42 * Math.sin(a)); } return [lerp(r.x, x, 0.8), lerp(r.z, z, 0.8)]; };
  const [a, b] = [at(n), at(n + 1)], p = set(lerp(a[0], b[0], smooth(0, 1, hop)), lerp(a[1], b[1], smooth(0, 1, hop))), w = lerp(turn, next, smooth(0.5, 0.72, f)), alarm = smooth(hear, hear + 0.22, t), sits = i === 2 ? smooth(2.2, 2.5, t) * smooth(4.4, 4.1, t) : 0;
  return { p, go: [Math.cos(w), 0, -Math.sin(w)], clip: 4, u: t * 0.7 + i * 0.3, to: hop > 0 && alarm === 0 ? [0, hop, smooth(0, 0.12, hop) * smooth(1, 0.88, hop)] : alarm > 0 || sits > 0 ? [3, t * 0.4, Math.max(alarm, sits)] : undefined };
};

// ---- The squirrel: along the fallen tree in runs and stops, a leap to the beech, and up round it.
const RUNS: [number, number, number][] = [[1.6, 2.7, 0.36], [4.3, 5.2, 0.62], [6.1, 7.1, 0.985]], JUMP = 7.12, HIGH = 0.42;
const squirrelAt = (_i: number, t: number): Now => {
  let u = 0.02, on = false, r = 0;
  for (const [a, b, to] of RUNS) { if (t > a) { const from = u, k = clamp((t - a) / (b - a)); (u = lerp(from, to, smooth(0, 1, k))), (on = k < 1), (r = k); } }
  const p = onLog(u), q = onLog(u + 0.01), long = Math.hypot(LOG[1][0] - LOG[0][0], LOG[1][2] - LOG[0][2]), step = u * long;
  if (t < JUMP) return { p, go: rise(p, q), clip: 3, u: t * 0.45, to: on ? [0, step / 0.95, smooth(0, 0.12, r) * smooth(1, 0.88, r)] : undefined, gone: t < 1.55 };
  // on to the bark, and round and up
  const a0 = 2.75, land: V3 = [BEECH[0] + TRUNK * Math.cos(a0), 3.55, BEECH[2] - TRUNK * Math.sin(a0) * -1];
  if (t < JUMP + HIGH) { const k = (t - JUMP) / HIGH; return { p: [lerp(p[0], land[0], k), lerp(p[1], land[1], k) + 0.9 * k * (1 - k), lerp(p[2], land[2], k)], go: norm([1, lerp(0.5, 0.9, k), 0.1]), clip: 1, u: k, up: norm([-0.4 * k, 1, 0.2]) }; }
  const s = t - JUMP - HIGH, hold = s < 0.5 ? 0 : s - 0.5, climb = 2.5 * hold, a = a0 - 0.42 * hold, out: V3 = [Math.cos(a), 0, Math.sin(a)], rad = TRUNK * (1 - 0.018 * climb);
  return { p: [BEECH[0] + rad * out[0], 3.55 + climb, BEECH[2] + rad * out[2]], go: norm([0.17 * Math.sin(a), 1, -0.17 * Math.cos(a)]), up: out, clip: 0, u: climb / 0.95 + 0.1, to: hold > 0 ? undefined : [4, 0.3, 1], gone: climb > 13 };
};

// ---- The hind and her fawn, farther up: they drink; the hind lifts her head; and off through the trees.
const DEER = [{ at: [12.2, -18.8] as [number, number], face: 2.7, off: 0.15, size: SIZES.deer, way: route([[12.2, -18.8], [8.2, -20.6], [2.6, -21.4], [-3.4, -21.8], [-10.4, -24], [-19, -29], [-28, -36]]) }, { at: [14.1, -17.8] as [number, number], face: 2.9, off: 0.32, size: SIZES.deer * 0.62, way: route([[14.1, -17.8], [9.6, -19.9], [3.6, -20.7], [-2.8, -21.0], [-9.8, -23.2], [-18, -28], [-28, -35]]) }];
const deerAt = (i: number, t: number): Now => {
  const d = DEER[i], bolt = FOX_AT + 0.35 + d.off, head = Math.max(smooth(3 + i, 3.5 + i, t) * smooth(5.6 + i, 5.1 + i, t), smooth(FOX_AT - 0.4, FOX_AT - 0.05, t));
  if (t < bolt) return { p: set(...d.at), go: [Math.cos(d.face), 0, -Math.sin(d.face)], clip: 4, u: 0.25 * t + 0.3 * i, to: head > 0 ? [3, 0.2 * t, head] : undefined };
  const a = t - bolt, s = 0.05 + 9.6 * (a - 0.35 * (1 - Math.exp(-a / 0.35))), p = d.way(s, 0), n = d.way(s + 0.4, 0), k = smooth(0, 0.25, a), g = rise(set(...p), set(...n)), stride = 4.4 * d.size;
  return { p: [p[0], y(...p) + 0.28 * d.size * Math.max(0, Math.sin((s / stride - 0.72) * 6.283)), p[1]], go: norm([lerp(Math.cos(d.face), g[0], k), g[1] * k, lerp(-Math.sin(d.face), g[2], k)]), clip: 0, u: s / stride, gone: s > 34 };
};

// ---- The fox: along the left bank to the pool's edge.
const FOX = route([[-13.5, -9.6], [-10.6, -7.6], [-8.0, -7.4], [-6.3, -7.0], [-5.15, -6.7]]), FOX_LONG = (() => { let s = 0; while (s < 30 && FOX(s, 0)[0] < -5.4) s += 0.05; return s; })();
const foxAt = (_i: number, t: number): Now => {
  const come = FOX_AT - 1.6, v = 2.1, full = FOX_LONG / v, s = clamp((t - come) / full) * FOX_LONG, slow = smooth(full, full - 0.6, t - come), p = FOX(s, 0), n = FOX(s + 0.2, 0), stop = 1 - slow, face = lerp(0, 1, smooth(0, 0.5, t - come - full)), g = rise(set(...p), set(...n)), low = smooth(12.4, 13.0, t) * smooth(14.6, 14.1, t);
  return { p: set(...p), go: norm([lerp(g[0], 0.93, face), g[1] * (1 - face), lerp(g[2], -0.36, face)]), clip: 2, u: s / 0.86, to: stop > 0 ? [low > 0.5 ? 4 : 3, t * 0.3, stop * (low > 0 && low < 1 ? 1 : 1)] : undefined, gone: s < 0.3 };
};

// ---- The fish: out of the pool at the foot of the step, and over it, or not.
const LEAPS = ([[0.9, -0.9, 1, 0], [2.9, 0.3, 0, 1], [4.0, -1.5, 1, 2], [6.0, -0.2, 1, 3], [9.4, -1.1, 0, 0], [10.7, 0.2, 1, 1], [12.1, -0.8, 1, 2], [13.6, 0.5, 0, 3], [14.7, -0.5, 1, 0], [16.2, -1.3, 1, 1]] as const).map(([t, x, over, who]) => { const go = who % 2 ? 1 : -1, from: V3 = [x * 0.7 - 0.85 * go + mid(-10), -0.1, -10.05], to: V3 = over ? [x * 0.7 + 0.8 * go + mid(-12.3), UP + 0.02, -12.35] : [x * 0.7 + 0.6 * go + mid(-10), 0, -10.7], T = over ? 1.06 : 0.86, up = (to[1] - from[1]) / T + 4.9 * T; return { t, from, to, T, up, who }; });
const fishAt = (i: number, t: number): Now => {
  const l = LEAPS.find((q) => q.who === i && t >= q.t - 0.25 && t <= q.t + q.T + 0.25);
  if (!l) return { p: [0, -3, 0], go: [1, 0, 0], clip: 0, u: 0, gone: true };
  const a = t - l.t, v: V3 = [(l.to[0] - l.from[0]) / l.T, l.up - 9.8 * a, (l.to[2] - l.from[2]) / l.T], p: V3 = [l.from[0] + v[0] * a, l.from[1] + l.up * a - 4.9 * a * a, l.from[2] + v[2] * a];
  // (seen a little from the side: it leaps aslant)
  return { p, go: norm([v[0] * 1.5, v[1], v[2] * 0.6]), clip: 0, u: t * 4.2 + i * 0.3 };
};
const HITS: Hit[] = LEAPS.flatMap((l) => [{ at: [l.from[0], 0, l.from[2]] as V3, t: l.t, go: [0, -2.2] as [number, number], hard: 0.55 }, { at: [l.to[0], l.to[1], l.to[2]] as V3, t: l.t + l.T, go: [0, -2.4] as [number, number], hard: 0.6 }]);
{ // the fox's and the deer's feet are dry; the hind goes through the brook
  let was = deerAt(0, FOX_AT);
  for (let t = FOX_AT; t < FOX_AT + 2; t += 0.02) { const a = deerAt(0, t); if (a.clip === 0 && was.clip === 0) for (const k of [0.05, 0.46]) if (Math.floor(a.u - k) !== Math.floor(was.u - k) && y(a.p[0], a.p[2]) < UP) HITS.push({ at: [a.p[0], UP, a.p[2]], t, go: [a.go[0] * 6, a.go[2] * 6], hard: 0.8 }); was = a; }
}

const SUN = { az: 122, el: 40 };
const camera = (t: number) => { const e = smooth(0, SECS, t), yaw = (lerp(5.5, -2.5, smooth(3, 15, t)) * Math.PI) / 180, pitch = (lerp(4.6, 3.6, e) * Math.PI) / 180, at: V3 = [0.7 - 1.0 * e, 1.62 + 0.1 * e, 2.6 - 1.4 * e]; return { at, look: [at[0] + 20 * Math.sin(yaw) * Math.cos(pitch), at[1] + 20 * Math.sin(pitch), at[2] - 20 * Math.cos(yaw) * Math.cos(pitch)] as V3 }; };
const FRESH: Record<string, string[]> = { beech: ["#3c5a2a", "#648a38", "#96b44c", "#ccd67c"], birch: ["#4a662e", "#7a9440", "#a8b858", "#d6dc90"], oak: ["#38522a", "#5c7a38", "#889c4a", "#b8bf70"] };
const lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2];
const dyed = (d: MeshData, cs: string[]): MeshData => { if (d.kind !== "foliage") return d; const o = Float32Array.from(d.colors), c = cs.map(hex); for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); } return { ...d, colors: o }; };
const TURF = hex("#64803c"), SHADE = hex("#3f5a34"), EARTH = hex("#6b5a42"), LITTER = hex("#94724a");
/** Where the bluebells stand. */
const bells = (x: number, z: number) => smooth(0.5, 0.64, n01(x / 5.5, z / 4.2, 41)) * smooth(0.7, 1.7, Math.abs(x - mid(z)) - half(z));

function flows(s: Cast) {
  const R = rng(5), tufts: Tuft[] = [], flowers: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 11000; i++) {
    const a = lerp(-0.95, 0.95, R()), r = Math.sqrt(lerp(4, 40 * 40, R() ** 1.5)), x = Math.sin(a) * r, z = 2.6 - Math.cos(a) * r, h = s.ground(x, z), d = Math.abs(x - mid(z)) - half(z);
    if (d < 0.25 || n01(x / 3.5, z / 3.5, 14) < 0.28 || RABBITS.some((q) => Math.hypot(q.x - x, q.z - z) < 1.0 && R() < 0.85)) continue;
    const c = tone(mix(TURF, hex("#93a04c"), 0.6 * R()), 0.8 + 0.5 * R()), k = bells(x, z);
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.2 * (0.5 + 1.0 * n01(x / 3, z / 3, 16)) * (d < 0.9 ? 1.7 : 1), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
    if (k > 0.3 && R() < k) flowers.push({ p: [x, h, z], slope: [0, 0], h: 0.3 * (0.8 + 0.5 * R()), c: tone(mix(hex("#5a62b8"), hex("#7a70c8"), R()), 0.85 + 0.35 * R()).map((v) => v ** 2.2) as V3, plume: 0 });
  }
  const hung: Shed[] = [];
  for (const t of TREES.slice(0, 9)) for (let i = 0; i < 9; i++) { const a = R() * 6.283, r = t.h * 0.35 * Math.sqrt(R()); hung.push({ at: [t.x + Math.cos(a) * r, t.h * lerp(0.4, 0.7, R()), t.z + Math.sin(a) * r], c: hex(["#a8b858", "#d6dc90", "#c0a860"][i % 3]) }); }
  // a kingfisher, down the brook, under the fallen tree and by us: blue, and gone
  const dart = along([{ p: [1.4, 2.2, -34], w: 0.02 }, { p: [0.4, 1.75, -24], w: 0.02 }, { p: [-0.6, 1.62, -16], w: 0.02 }, { p: [-0.9, 1.5, -11], w: 0.02 }, { p: [-1.4, 0.95, -6.5], w: 0.02 }, { p: [-3.4, 1.1, -2.6], w: 0.02 }, { p: [-8, 1.9, 1], w: 0.02 }]);
  return [
    flock({ way: dart, n: 1, span: 0.01, head: -11 * 5.0, speed: 11, size: 0.42, back: "#2c7ca8", belly: "#d08a4a", floor: 0 }),
    grasses(tufts, { blades: 9, seg: 3, wide: 0.24, seed: 1, thick: 0.01, shadow: false }),
    grasses(flowers, { blades: 6, seg: 3, wide: 0.2, seed: 2, thick: 0.026, shadow: false }),
    falling({ from: hung, size: 0.055, rest: { at: [-30, -50], side: 60, ground: (x, z) => Math.max(s.ground(x, z), Math.abs(x - mid(z)) < half(z) ? LEVEL(z) : -9) }, blown: (t) => 0.4 * t, until: 20 }),
    beasts({ clips: WILD, make: rabbit(2), tints: ["#ffffff", "#e8dccb", "#d2c4b2", "#fff4e4", "#dccdb8"], sizes: RABBITS.map((r) => r.size), at: rabbitAt, front: 0.6, rear: -0.75, middle: 0.6, head: 0.6 }),
    beasts({ clips: WILD, make: squirrel(2), tints: ["#ffffff"], sizes: [SIZES.squirrel], at: squirrelAt, front: 0.55, rear: -1.4, middle: 0.5, head: 0.55 }),
    beasts({ clips: WILD, make: hind(2), tints: ["#ffffff", "#f0dcc4"], sizes: DEER.map((d) => d.size), at: deerAt }),
    beasts({ clips: WILD, make: fox(2), tints: ["#ffffff"], sizes: [SIZES.fox], at: foxAt, front: 0.6, rear: -1.2, middle: 0.8, head: 0.7 }),
    beasts({ clips: FISH, make: fish(2), tints: ["#ffffff", "#e8d8d0", "#ffffff", "#dcd8d0"], smear: 0.4, sizes: [1.3, 1.12, 1.22, 1.06], at: fishAt, front: 0.5, rear: -0.6, middle: 0.01, head: 0.2, swing: 0 }),
    // the step: one broad sheet and two threads beside it, and what they throw up
    fall({ top: [mid(STEP) - 0.2, UP + 0.03, STEP + 0.25], foot: [mid(STEP) - 0.2, 0, STEP + 0.85], wide: 2.6, along: [1, 0], strands: 26, colour: "#fbfffc", deep: "#7fa8a0", seed: 3, out: 0.35, lift: 1.7 }),
    fall({ top: [mid(STEP) + 1.75, UP + 0.02, STEP + 0.2], foot: [mid(STEP) + 1.8, 0, STEP + 0.6], wide: 0.5, along: [1, 0], strands: 6, colour: "#f2f8f6", deep: "#8cb4aa", seed: 5, out: 0.25, lift: 1.7 }),
    spray({ hits: HITS, each: 40, most: 6000, colour: "#c4d4d2", size: 0.62 }),
    wakes({ hits: [...HITS, ...Array.from({ length: 60 }, (_, i): Hit => ({ at: [mid(STEP) + 2.4 * (((i * 0.618) % 1) - 0.5), 0, STEP + 1.0], t: i * 0.36 - 2, go: [0, 0], hard: 0.45 }))], most: 400, colour: "#c2d4cc", v: [0.02, 0.4] }),
    mist({ from: [-0.9, 0, 0.9].map((x) => ({ at: [mid(STEP) + x, 0.25, STEP + 0.9] as V3, every: 0.5, size: 0.9, rise: 0.4, strength: 0.09 })), dark: "#8fa89c", bright: "#e8eee0", light: () => 0.6, life: 2.4 }),
  ];
}

const scene: Stage = {
  name: "By the brook",
  camera: { ...camera(0), fov: 46 },
  sun: { ...SUN, color: "#fff2c4", power: 7.4, reach: 30, centre: [0, 0, -13], gates: { rest: 0.05, above: [6.5, 13], at: [[4.9, -7.2, 2.6, 3.4, 10, 1.0], [-0.9, -10.6, 2.6, 2.2, 0, 0.9], [-6.6, -6.6, 2.4, 1.7, 0, 0.8], [9.4, -20.7, 3.8, 2.6, -10, 1.0], [-3.0, -15.8, 3.6, 0.9, 0, 0.7], [-2, -34, 13, 5, 0, 2]] } },
  sky: { top: "#8cbcd4", low: "#eef4e0", glow: "#fff8d8", glowPower: 0.5 },
  ambient: { sky: "#a4c4c4", ground: "#5c6e3e", power: 1.8 },
  air: { color: "#a8c49a", glow: "#f0f0b4", density: 0.009, base: 0, fall: 40, start: 10, sky: 0.02, shafts: 0.026, spread: 0.3, skyLit: 0 },
  water: { level: 0, at: (_x, z) => LEVEL(z), shallow: "#6f8262", deep: "#2c4a40", ripple: 0.55, size: 62, foam: 0.75, breeze: 0.5, rings: 0.18, river: { v: [0.06, 0.55], white: (x, z) => clamp(0.8 * Math.exp(-(((z - STEP - 1.1) / 1.0) ** 2)) + 0.35 * smooth(-13.4, -11.8, z) * (z < STEP ? 1 : 0) + 0.12 * n01(x / 2, z / 2, 33)) } },
  ground: { y, far: 260, grain: 0.9, fine: [6, 40, 0.12],
    colour: (x, z, h, sl) => {
      const d = Math.abs(x - mid(z)) - half(z);
      let c = mix(TURF, SHADE, smooth(0.42, 0.72, n01(x / 6, z / 6, 21)));
      c = mix(c, LITTER, 0.7 * smooth(0.56, 0.76, n01(x / 4, z / 4, 22)));
      c = mix(c, mix(hex("#5c64a8"), SHADE, 0.45), 0.75 * bells(x, z));
      c = mix(c, hex("#5a7a3a"), 0.8 * smooth(0.6, 1.2, sl) * smooth(2, 0.4, d));
      return mix(c, mix(EARTH, hex("#8a8672"), smooth(0.4, 0.7, n01(x / 0.8, z / 0.8, 24))), smooth(0.35, -0.1, d) + 0 * h);
    } },
  bloom: 1,
  ao: 1,
  grade: { exposure: 1.12, saturation: 1.05, contrast: 1.09, shadows: "#e2f0ee", lights: "#fffae0", vignette: 0.32 },
  build(s) {
    const R = rng(3);
    // (the crowns that hang into the picture are dressed with sprays: their own leaves are too large so near)
    const own = (t: (typeof TREES)[number]) => { const far = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: far < 62 ? 2 : 1 })].flat().map((m) => dyed(m, FRESH[t.kind])); return far < 19 ? dressed(parts, { seed: t.seed + 1, dist: far, spice: ["#dfe08a"], ivy: t.kind === "beech" ? 0.4 : 0 }) : parts; };
    for (const t of TREES) for (const m of own(t)) s.add(m, { at: [t.x, y(t.x, t.z) - 0.15, t.z], shadow: m.kind !== "foliage", tree: { moss: t.kind === "birch" ? 0.3 : 0.9 }, tag: "trees" });
    // the fallen tree, mossy above, with a few stubs
    const m = new Mesh("bark"), N = 16, bark = hex("#5e5242");
    tube(m, { p: Array.from({ length: N + 1 }, (_, i) => { const u = lerp(-0.07, 1.09, i / N), p = onLog(u); return [p[0], p[1] - lerp(0.36, 0.27, clamp(u)), p[2]] as V3; }), r: Array.from({ length: N + 1 }, (_, i) => lerp(0.38, 0.28, i / N)), w: Array(N + 1).fill(0) }, 14, (i, k) => tone(bark, 0.75 + 0.5 * n01(i * 0.8, k * 0.9, 51)), { capStart: true });
    for (const [u, a, L] of [[0.22, 1.1, 0.9], [0.55, 2.0, 0.6], [0.8, 0.9, 0.8]]) { const p = onLog(u); tube(m, { p: [[p[0], p[1] - 0.2, p[2]], [p[0] + 0.2 * L, p[1] + 0.32 * L * Math.sin(a), p[2] + 0.6 * L * Math.cos(a)]], r: [0.1, 0.06], w: [0, 0] }, 7, () => tone(bark, 0.9)); }
    s.add(m.done(), { at: [0, 0, 0], tag: "log" });
    // moss and small plants along its back
    const moss = new Mesh("foliage", true);
    for (let i = 0; i < 520; i++) { const u = R(), p = onLog(u), a = (R() - 0.5) * 2.1, r = lerp(0.36, 0.27, u); leaf(moss, [p[0] + (R() - 0.5) * 0.3, p[1] - r + r * Math.cos(a) + 0.01, p[2] + r * Math.sin(a)], norm([0, Math.cos(a), Math.sin(a)]), norm([0, Math.cos(a) + 0.4, Math.sin(a)]), 0.09 + 0.08 * R(), tone(hex("#6e8a3a"), 0.7 + 0.6 * R()), 0.9, R); }
    s.add(moss.done(), { tag: "log" });
    // stones of the step, in the pool and along it
    for (const [n, x, z, k, up] of [["boulder-limestone", mid(STEP) + 3.0, -11.5, 0.8, 0.1], ["boulder-limestone", mid(STEP) - 2.7, -11.5, 0.72, 0.1], ["stone-limestone", mid(STEP) + 1.25, -11.2, 1.2, 0.0], ["boulder-limestone", -2.9, -3.2, 0.5, 0], ["slab-limestone", 3.1, -2.6, 0.7, 0], ["boulder-limestone", 2.6, -7.8, 0.6, 0], ["stone-limestone", -2.6, -2.4, 1.0, 0], ["rubble-limestone", -4.6, -9.6, 0.8, 0]] as const) s.add([MODELS[`painted-${n}`](Math.round(x * 7 + 300), { detail: 2 })].flat(), { at: [x, Math.max(y(x, z), -0.25) - 0.08 + up, z], scale: k, turn: R() * 360, tint: "#b4c0a0", tag: "rocks" });
    // ferns where they frame it: under the beech, by the fallen tree, on the empty slope
    for (const [i, [x, z, k]] of [[6.0, -12.3, 1.1], [9.9, -13.4, 1.25], [11.2, -10.2, 1.1], [8.4, -16.6, 1.0], [-5.6, -10.9, 1.1], [-6.9, -12.4, 1.3], [-4.6, -15.4, 1.0], [3.7, -13.0, 0.9], [10.2, -7.6, 1.0], [-7.8, -9.9, 0.9]].entries()) for (const q of [MODELS["painted-fern"](i + 40, { detail: 2 })].flat()) s.add(q, { at: [x, y(x, z) - 0.05, z], scale: 1.9 * k, turn: 137 * i, tag: "under" });
    for (let i = 0, n = 0; i < 6000 && n < 46; i++) {
      const x = lerp(-20, 20, R()), z = lerp(-4, -42, R()), d = Math.abs(x - mid(z)) - half(z);
      if (d < 0.7 || inWay(x, z) || n01(x / 5, z / 5, 61) < 0.52 || RABBITS.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6) || Math.hypot(x - HOLE[0], z - HOLE[1]) < 1.3 || (x < -4 && z > -9.4 && z < -5.4) || DEER.some((q) => Math.hypot(q.at[0] - x, q.at[1] - z) < 2.4)) continue;
      const T = n % 5 === 4 ? "painted-hazel" : "painted-fern";
      for (const q of [MODELS[T](i, { detail: z > -18 ? 2 : 1, ...(T === "painted-hazel" ? { h: 2.2 } : {}) })].flat()) s.add(q, { at: [x, y(x, z) - 0.05, z], turn: R() * 360, tag: "under" });
      n++;
    }
  },
  flows,
  film: { secs: SECS, camera, clock, wind: 0.36, blow: [-0.8, 0.4] },
};
export default scene;
