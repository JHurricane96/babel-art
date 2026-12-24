// Loose hills over a sea of cloud, at sunrise. Pieces of the land hang in the air with their woods still on them, and their streams run over the edge and blow away. Out of the cloud below comes a great ray, cloud running off its wings; it swims up past the four, who stand
// at the edge of one of the hills, so near that the grass lies down under it, and goes on between the hills into the light, and lesser ones after it. At the left the cloud pours over a pass in the mountains. We look north (-z) and a little down.
import type { Cast, Stage, V3 } from "../stage";
import { EGRET, beasts, egret, type Now } from "../beasts";
import { cloths, grasses, type Live, type Tuft } from "../flow";
import { along } from "../flock";
import { falling, type Shed } from "../leaves";
import { mist } from "../river";
import { plunge, rill } from "../streams";
import { BED, DRY, GRASS, edgeOf, handrail, isle, rockAt, steps, topOf, type Isle } from "../isles";
import { ropeBridge } from "../places";
import { Yard, type Cabin } from "../harbour";
import { hubOf, mill, sails } from "../mill";
import { rigged } from "../rig";
import { Mason } from "../city";
import { bush } from "../trees";
import { cloudSea } from "../cloudsea";
import { flight, ray } from "../ray";
import { dressed } from "../trees";
import { through } from "../steps";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180, SECS = 20, sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], SUN = { az: 24, el: 8 }, CLOUD = -62;
// ---- The hill we stand on, and the mountains that stand out of the cloud far off, with a pass between two of them.
const rim = (x: number) => -5.2 + 2.2 * (n01(x / 5, 3, 1) - 0.5) + 0.8 * (n01(x / 1.4, 5, 2) - 0.5) - 6.5 * Math.exp(-(((x + 7.6) / 3.6) ** 2)) + 9 * smooth(2.5, 9, x) + 14 * smooth(-13, -20, x), PASS: V3 = [-292, 52, -620];
const far = (x: number, z: number): number => {
  const r = Math.hypot(x, z); if (r < 380) return -400;
  const n = (k: number, s: number) => n01(x / s, z / s, k), rid = (k: number, s: number) => 1 - Math.abs(n(k, s) - 0.5) * 2, az = Math.atan2(x, -z) / rad,
    // high at the left, open towards the sun, lower peaks at the right
    lift = smooth(-9, -30, az) + 0.5 * smooth(36, 52, az) + 0.08 * smooth(900, 1500, r), a = rid(11, 330), b = rid(12, 120), c = rid(15, 46), h = -230 + lift * smooth(400, 720, r) * (150 + 330 * a ** 2.4 + 150 * b ** 2 * (0.35 + a) + 46 * c ** 2) + 9 * (n(14, 13) - 0.5);
  const d = Math.hypot(x - PASS[0], z - PASS[2]), into = smooth(210, 60, d); return lerp(h, Math.min(h, PASS[1] - 34 + 0.42 * d), into);
};
const y = (x: number, z: number): number => {
  if (Math.hypot(x, z) > 60) return far(x, z);
  const n2 = n01(x / 6, z / 6, 4) - 0.5, n3 = n01(x / 1.8, z / 1.8, 5) - 0.5, d = z - rim(x) + 0.5 * n3, back = 24 - z, top = 0.55 * n2 * smooth(0, 4, d) + 0.12 * n3 + 0.05 * Math.max(0, d);
  return lerp(-420, top, Math.min(smooth(-2.4, 0.4, d), smooth(-2, 1, back))) - 3.2 * smooth(1.2, -0.8, d);
};
// ---- The loose hills: each another, and a way from one to the next. From our edge a rope bridge goes to the landing; loose stones lead on to the village; a stair of stones turns up to the spring; plank bridges go over to the mills and to the needle.
// Water springs from the rock of the highest, falls to the village, runs through it by a pool and goes over the edge into the cloud.
const V_SPRING: V3 = [27, 33, -170], V_TOWN: V3 = [64, -20, -128], TO_US = Math.atan2(128, -52);
/** The village's ground: three broad steps up toward the back at the right, walls of rock between; and the bed of its stream. */
const RUN: [number, number, number][] = [[-15, -11, 5.4], [-15.4, -4, 3.4], [-11, 5, 1.7], [-13.5, 14, 1.6], [-11, 22, 1.9], [-12.6, 31, 3.2], [-18.6, 45.8, 3.6]], runAt = (x: number, z: number) => { let d = 1e9, w = 1; for (let i = 0; i < RUN.length - 1; i++) { const [a, b, r0] = RUN[i], [c, e, r1] = RUN[i + 1], u = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)), q = Math.hypot(x - lerp(a, c, u), z - lerp(b, e, u)) - lerp(r0, r1, u); if (q < d) (d = q), (w = lerp(r0, r1, u)); } void w; return d; };
const upTown = (x: number, z: number) => 0.62 * x - 0.78 * z + 2.4 * (n01(x / 9, z / 9, 61) - 0.5), townShape = (x: number, z: number, h: number) => { const s = upTown(x, z); return Math.min(0.35 * h + 1.2 + 5.6 * smooth(6.5, 8.6, s) + 6.2 * smooth(20, 22.2, s), 1.0 + 60 * smooth(1.4, 9, runAt(x, z)) + 0.9 * Math.max(-0.6, runAt(x, z))); };
const springShape = (x: number, z: number, h: number) => 0.4 * h + 1 + 17 * Math.exp(-((Math.hypot((x + 5) * 1.15, z + 6) / 5.4) ** 2.4)) * (0.8 + 0.5 * n01(x / 3, z / 3, 62)) + 7 * Math.exp(-((Math.hypot(x + 10, z + 1) / 4) ** 2)) - 0.9 * smooth(5.4, 3.6, Math.hypot(x - 1.5, (z - 2.5) * 1.1));
const FIELD = [hex("#c9a74e"), hex("#8fa352"), hex("#d8bd6c"), hex("#7c9448")], millPaint = (x: number, z: number, _h: number, up: number): V3 | null => { const b = Math.floor((0.9 * x + 0.5 * z) / 5.2), e = ((0.9 * x + 0.5 * z) / 5.2 + 100) % 1; return up < 0.7 || Math.hypot(x, z) > 19 ? null : e < 0.07 ? hex("#6f7a44") : tone(FIELD[((b % 4) + 4) % 4], 0.9 + 0.2 * n01(x * 1.5, z * 1.5, 63)); };
const PATHC = hex("#cdbb98"), LANES: [number, number][][] = [[[-30, 10], [-18, 16], [-6, 13], [4, 14], [14, 12]], [[4, 14], [5, 4], [9, -3]], [[9, -3], [19, -1], [27, -3]], [[9, -3], [6, -13], [8, -22]]], laneAt = (x: number, z: number) => { let d = 1e9; for (const l of LANES) for (let i = 0; i < l.length - 1; i++) { const [a, b] = l[i], [c, e] = l[i + 1], u = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)); d = Math.min(d, Math.hypot(x - lerp(a, c, u), z - lerp(b, e, u))); } return d; };
const townPaint = (x: number, z: number, _h: number, up: number): V3 | null => { if (up < 0.66) return null; const r = runAt(x, z); if (r < 0.9) return mix(hex("#a39a86"), hex("#6f7668"), n01(x, z, 64)); const l = laneAt(x, z) + 0.7 * (n01(x / 2, z / 2, 65) - 0.5); return l < 1.25 ? tone(PATHC, 0.88 + 0.24 * n01(x * 1.3, z * 1.3, 66)) : null; };
const ISLES: (Isle & { name: string })[] = [
  { name: "town", at: V_TOWN, r: 36, deep: 50, seed: 1, swell: 0.12, shape: townShape, paint: townPaint, wet: [[Math.atan2(31, -12.6), 4]], fine: 1.7 },
  { name: "spring", at: V_SPRING, r: 15, deep: 40, seed: 2, shape: springShape, wet: [[0.72, 2.4]], fine: 1.4 },
  { name: "landing", at: [-1, -11, -47], r: 7.2, deep: 17, seed: 3, swell: 0.05 },
  { name: "mills", at: [168, -6, -190], r: 23, deep: 26, seed: 4, long: 1.35, swell: 0.16, paint: millPaint, block: 0.35, fine: 1.3 },
  { name: "needle", at: [-34, 16, -206], r: 8.5, deep: 84, seed: 5, swell: 0.1, block: 0.55, fine: 1.4 },
  { name: "wood", at: [-88, -26, -300], r: 34, deep: 44, seed: 6, swell: 0.3 },
  { name: "crown", at: [150, 82, -400], r: 33, deep: 48, seed: 7, swell: 0.34, long: 1.35, block: 0.45 },
  { name: "slab", at: [262, 8, -430], r: 46, deep: 44, seed: 8, long: 1.5, swell: 0.08, block: 0.8 },
  { name: "far", at: [-20, 70, -520], r: 36, deep: 24, seed: 9, long: 1.5, block: 0.3 },
  { name: "garden", at: [108, -45, -112], r: 9, deep: 15, seed: 11, swell: 0.06, block: 0.3, paint: (x, z, _h, up) => (up < 0.7 ? null : Math.abs(((x * 0.8 + z * 0.6 + 60) / 2.4) % 1 - 0.5) < 0.3 ? tone(hex("#a8b04e"), 0.85 + 0.3 * n01(x, z, 67)) : hex("#7a5a40")) },
  { name: "low", at: [206, -34, -290], r: 17, deep: 30, seed: 10, swell: 0.3 },
];
const by = (n: string) => ISLES.find((o) => o.name === n)!, onTop = (n: string, x: number, z: number): V3 => { const o = by(n); return [o.at[0] + x, topOf(o, x, z), o.at[2] + z]; }, atEdge = (n: string, a: number, k = 0.97): V3 => { const o = by(n), e = edgeOf(o, a) * k; return onTop(n, Math.cos(a) * e, Math.sin(a) * e); }, toward = (n: string, p: V3 | [number, number, number]) => Math.atan2(p[2] - by(n).at[2], p[0] - by(n).at[0]);
/** The way: where each bridge and each row of stones begins and ends. */
const HEAD: V3 = [-7.4, 0.35, -11.4], LAND = atEdge("landing", toward("landing", HEAD)), OFF = atEdge("landing", toward("landing", onTop("town", -30, 10))), IN = atEdge("town", Math.atan2(10, -30)), UP0 = atEdge("town", 2.9), UP1 = atEdge("spring", 0.5), MILL0 = atEdge("town", -0.32), MILL1 = atEdge("mills", toward("mills", MILL0)), NEED0 = atEdge("spring", toward("spring", by("needle").at)), NEED1 = atEdge("needle", toward("needle", V_SPRING));
const OVER = steps(OFF, IN, { n: 10, r: [1.7, 2.8], seed: 3, bend: 7, rise: 3 }), STAIR = steps(UP0, UP1, { n: 13, r: [1.4, 3.3], seed: 5, around: { at: [27, -146], from: 2.0, turns: -0.62, out: 15 } });
const STONES = [...OVER.stones, ...STAIR.stones], LOOSE: Isle[] = Array.from({ length: 14 }, (_, i) => { const R = rng(i + 70), o = ISLES[[0, 0, 1, 3, 4, 5, 6, 7, 0, 3][i % 10]], a = R() * TAU, r = o.r * (0.95 + 0.25 * R()), k = (0.04 + 0.07 * R()) * o.r + 0.6; return { at: [o.at[0] + Math.cos(a) * r, o.at[1] - o.deep * (0.1 + 0.7 * R()), o.at[2] + Math.sin(a) * r] as V3, r: k, deep: k * (1 + 0.8 * R()), seed: i + 90, swell: 0.1, block: 0.3 + 0.4 * R(), long: 0.8 + 0.5 * R() }; }).filter((q) => !(q.at[0] > -4 && q.at[0] < 30 && q.at[2] > -100));

// ---- The great ray's way: up out of the cloud at the right, by us, between the hills and away.
const WAY = along([{ p: [-176, -116, -176], w: 1 }, { p: [-132, -88, -150], w: 1 }, { p: [-92, -56, -116], w: 1 }, { p: [-60, -26, -82], w: 1 }, { p: [-46, -4, -56], w: 1 }, { p: [-37, 13, -54], w: 1 }, { p: [-36, 28, -78], w: 1 }, { p: [-48, 43, -116], w: 1 }, { p: [-78, 57, -162], w: 1 }, { p: [-112, 70, -216], w: 1 }, { p: [-160, 86, -290], w: 1 }, { p: [-210, 104, -380], w: 1 }]),
  S0 = through([[-4, 22, 13], [0, 74, 13], [3, 112, 13.2], [9, 192, 13.6], [14, 262, 14.4], [21, 366, 15]]), BIG = { way: WAY, s: S0, size: 21, beat: 0.26, wide: 40, at: 0.1, rest: (t: number) => smooth(8.6, 10, t) * smooth(13.4, 11.8, t) }, OUT = (() => { const f = flight(BIG); let t = -3; while (t < 12 && f.place(t)[1] < CLOUD + 7) t += 0.05; return t; })(), UPAT = flight(BIG).place(OUT),
  LESS = ([[-34, 7.6, 12, 6, 0.42, 0.3], [-52, 6.4, -13, 1, 0.46, 0.8]] as const).map(([lag, size, side, high, beat, at]) => ({ way: WAY, s: (t: number) => S0(t) + lag + 3 * Math.sin(t * 0.5 + at * 9), size, beat, wide: 40, at, off: [side, high] as [number, number], rest: (t: number) => smooth(0.35, 0.8, Math.sin(t * 0.62 + at * 20)) })), LEAVES_CLOUD = LESS.map((q) => { const f = flight(q); let t = -4; while (t < 16 && f.place(t)[1] < CLOUD + 5) t += 0.05; return { t, p: f.place(t), size: q.size }; });
/** How hard its wings press the air down on us (0 to 1). */
const PRESS = (t: number) => { const p = flight(BIG).place(t); return Math.exp(-((Math.hypot(p[0] + 6, p[2] + 8) / 46) ** 2)); };

const YAW = through([[0, 17, 0], [4.5, 15], [8, 6], [11, -7], [14.5, -9], [20, 5, 0]]), UP = through([[0, -10, 0], [4.5, -8.5], [8.5, -5.5], [12, -2.2], [15, -1.8], [20, -3.6, 0]]), EYE0: V3 = [1.2, 6.6, 3.8];
const camera = (t: number) => { const e = smooth(0, SECS, t), a = YAW(t) * rad, b = UP(t) * rad, at: V3 = [EYE0[0] - 0.9 * e, EYE0[1] + 0.2 * e, EYE0[2] - 1.2 * e]; return { at, look: [at[0] + 20 * Math.sin(a) * Math.cos(b), at[1] + 20 * Math.sin(b), at[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 }; };
const WHO = [{ x: -7.0, z: -8.6, coat: "#7a2c20", cloak: "#c63a22", turn: 40, p: { head: "hood", staff: 1 } }, { x: -5.8, z: -7.6, coat: "#6a5228", cloak: "#dca02c", turn: 46, p: { head: "hood", staff: 0 } }, { x: -8.4, z: -8.2, coat: "#2c4460", cloak: "#2f6c9c", turn: 34, p: { head: "bare", staff: 0 } }, { x: -9.4, z: -6.9, coat: "#38502c", cloak: "#4c7c40", turn: 44, p: { head: "hood", staff: 1 } }] as { x: number; z: number; coat: string; cloak: string; turn: number; p: Record<string, string | number> }[];
/** They turn after it, each in its own time. */
const TURNED = WHO.map((w, i) => { const f = flight(BIG), l: number[] = []; let a = w.turn; for (let k = 0; k <= SECS * 30 + 2; k++) { const p = f.place(k / 30 - 0.3 - 0.15 * i); let d = Math.atan2(p[0] - w.x, -(p[2] - w.z)) / rad - a; d = ((d + 540) % 360) - 180; a += clamp(d, -40, 40) * 0.045; l.push(a); } return l; }), turned = (i: number, t: number) => { const u = clamp(t * 30, 0, SECS * 30), k = Math.floor(u); return lerp(TURNED[i][k], TURNED[i][k + 1], u - k); };

// ---- Trees on the hills: old, few, wind-bent; blossom on some.
const SMOKE: V3[] = [], MILLS = [[-8, 3, 15, 30], [13, -4, 13, 44]] as const;
/** A mill's sails, that turn: once round in so many seconds. */
const turning = ([x, z, h, turn]: readonly [number, number, number, number], round: number): Live => { const p = onTop("mills", x, z), a = turn * rad, X: V3 = [Math.cos(a), 0, -Math.sin(a)], Z: V3 = [Math.sin(a), 0, Math.cos(a)], b = hubOf(h), hub: V3 = [p[0] + X[0] * b[0] + Z[0] * b[2], p[1] - 0.4 + b[1], p[2] + X[2] * b[0] + Z[2] * b[2]]; return rigged({ rest: [{ p: b, x: [1, 0, 0], y: [0, 1, 0] }], at: (t) => { const w = (-t / round) * TAU, c = Math.cos(w), s = Math.sin(w); return [{ p: hub, x: [X[0] * c, s, X[2] * c], y: [-X[0] * s, c, -X[2] * s] }]; }, solid: [{ mesh: sails(h), bind: () => [0, 0, 0] }], shadow: false, tint: "vColor.rgb = color;" }); };
/** Small flags along a bridge's rope, on its side toward us. */
const flags = (a: V3, b: V3, sag: number, every: number, side: number) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(L / every); return Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, w = Math.abs(u * 2 - 1); return { at: [lerp(a[0], b[0], u) - ((b[2] - a[2]) / L) * 0.75 * side, lerp(a[1], b[1], u) - sag * 4 * u * (1 - u) + 1.05 + 0.5 * w ** 4, lerp(a[2], b[2], u) + ((b[0] - a[0]) / L) * 0.75 * side] as V3, turn: (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / Math.PI + 90, colour: ["#c8492f", "#efe2c4", "#d99a3a"][i % 3], long: 0.75, top: 0.42, hem: 0.36, seed: 0.1 + 0.37 * i }; }); };
const DYE: Record<string, string[]> = { pine: ["#23402f", "#3d6242", "#688a52", "#a3b36a"], maple: ["#8a3f52", "#bc6474", "#e09a9c", "#f6cfc4"], birch: ["#5d6f32", "#8d9c42", "#bfc45c", "#e4e09a"], cypress: ["#1f3a30", "#34584a", "#5a7c5c", "#90a474"] }, lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2],
  dyed = (d: MeshData, cs: string[]): MeshData => { if (d.kind !== "foliage") return d; const o = Float32Array.from(d.colors), c = cs.map(hex); for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); } return { ...d, colors: o }; };
interface Tree { x: number; y: number; z: number; kind: string; h: number; seed: number }
const TREES: Tree[] = (() => { const l: Tree[] = [], put = (n: string, x: number, z: number, kind: string, h: number, seed: number) => { const p = onTop(n, x, z); l.push({ x: p[0], y: p[1], z: p[2], kind, h, seed }); }, R = rng(17), strew = (n: string, k: number, h: [number, number], kinds: string[], gap: number, ok: (x: number, z: number) => boolean = () => true) => { const o = by(n), mine: [number, number][] = []; for (let i = 0, q = 0; q < 900 && i < k; q++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.86 * edgeOf(o, a), x = r * Math.cos(a), z = r * Math.sin(a); if (!ok(x, z) || mine.some(([u, v]) => Math.hypot(u - x, v - z) < gap)) continue; mine.push([x, z]); put(n, x, z, kinds[Math.floor(R() * kinds.length)], lerp(h[0], h[1], R()), i + o.seed * 7); i++; } };
  // one great old tree in the village, blossom by its water; elsewhere each hill has its own
  put("town", 0, 7, "maple", 15, 3), put("town", -21, -16, "maple", 9, 5), put("town", -23, 3, "birch", 9, 6), put("town", 24, 13, "pine", 11, 8), put("town", 29, 5, "pine", 8, 9), put("town", -4, -27, "cypress", 12, 10), put("town", 1, -29, "cypress", 14, 11);
  put("spring", 8, 7, "maple", 10, 21), put("spring", -9, 7, "pine", 9, 22), put("spring", 7, -7, "pine", 7, 23); put("landing", -4, 1.6, "maple", 6.5, 33); put("needle", 3, 2.6, "pine", 7, 41);
  strew("mills", 5, [7, 10], ["birch"], 6, (x, z) => Math.hypot(x, z) > 17); strew("wood", 46, [12, 24], ["pine", "cypress", "pine"], 4.4); strew("crown", 9, [10, 16], ["maple", "pine"], 7); strew("far", 14, [10, 17], ["pine"], 6); strew("low", 9, [8, 13], ["birch", "maple"], 5); strew("slab", 8, [9, 14], ["pine"], 9, (x) => x < -20);
  return l; })();
/** The water: where it comes out of the rock, its pools, and where it goes over. */
const LIP = onTop("town", RUN[5][0] * 1.0, RUN[5][1]), WATER = by("town").at[1] + 1.05, POOL = by("spring").at[1] + 0.95, SPOUT: V3 = [V_SPRING[0] - 1.6, V_SPRING[1] + 8.6, V_SPRING[2] - 2.6], SLIP = (() => { const o = by("spring"), e = edgeOf(o, 0.72); return [V_SPRING[0] + Math.cos(0.72) * e, POOL, V_SPRING[2] + Math.sin(0.72) * e] as V3; })(), EDGE = (() => { const o = by("town"), a = Math.atan2(RUN[5][1], RUN[5][0]), e = edgeOf(o, a); return [V_TOWN[0] + Math.cos(a) * e, WATER, V_TOWN[2] + Math.sin(a) * e] as V3; })();
void LIP;
const FALLS = [
  { top: EDGE, foot: [EDGE[0] - 4, CLOUD - 4, EDGE[2] + 10] as V3, wide: 6.6, a: Math.atan2(RUN[5][1], RUN[5][0]), out: 5, strands: 30 },
  { top: SLIP, foot: [V_TOWN[0] - 15, WATER, V_TOWN[2] - 11] as V3, wide: 3.8, a: 0.72, out: 2.4, strands: 15 },
  { top: SPOUT, foot: [V_SPRING[0] + 0.8, POOL, V_SPRING[2] + 1] as V3, wide: 1.7, a: 0.9, out: 0.8, strands: 9 },
];

/** The birds' way: in at the right, over the mills, up across the gold about the sun and out over the top, before the ray comes. Dark on the brightest of the sky: that is where a bird reads. */
const CRANES = (() => { const q = (az: number, el: number, d: number): { p: V3; w: number } => ({ p: [d * Math.sin(az * rad), 6 + d * Math.tan(el * rad), -d * Math.cos(az * rad)], w: 1 }); return along([q(74, 1, 150), q(62, 4, 140), q(50, 7.5, 130), q(39, 11, 122), q(30, 15.5, 115), q(22, 22, 108), q(14, 31, 100)]); })();
const craneAt = (i: number, t: number): Now => { const T = CRANES.table, k = Math.ceil(i / 2), side = i % 2 ? 1 : -1, s = 34 + 10.5 * t - 8 * k, at = (q: number): V3 => { const u = clamp(q / CRANES.long) * (T.length - 1), j = Math.min(T.length - 2, Math.floor(u)); return [0, 1, 2].map((c) => lerp(T[j].p[c], T[j + 1].p[c], u - j)) as V3; }, a = at(s), b = at(s + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, out = side * 6 * k; return { p: [a[0] - ((b[2] - a[2]) / l) * out, a[1] + 0.5 * Math.sin(t * 0.8 + i) + 0.3 * k, a[2] + ((b[0] - a[0]) / l) * out], go: norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), clip: 0, u: 0.8 * t + 0.16 * k + 0.05 * i }; };
/** Places along the line where the sea of cloud lies against the mountains. */
const SHORE: V3[] = (() => { const l: V3[] = []; for (let a = -62; a < 62; a += 0.5) { let was = -1; for (let r = 390; r < 1100; r += 9) { const x = r * Math.sin(a * rad), z = -r * Math.cos(a * rad), d = far(x, z) - (CLOUD + 4); if (d > 0 && was <= 0) { if (!l.some((p) => Math.hypot(p[0] - x, p[2] - z) < 21)) l.push([x, CLOUD + 5, z]); break; } was = d; } } return l; })();
const sunAt = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];
function flows(s: Cast): Live[] {
  const R = rng(6), tufts: Tuft[] = [], bloom: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 9000; i++) {
    const x = lerp(-24, 12, R()), z = lerp(-13, 8, R()), h = s.ground(x, z); if (h < -1.4 || Math.hypot(x - EYE0[0], z - EYE0[2]) < 4.2 || WHO.some((w) => Math.hypot(w.x - x, w.z - z) < 0.55)) continue;
    const c = tone(mix(GRASS, DRY, R()), 0.85 + 0.5 * R());
    if (n01(x / 2.6, z / 2.6, 51) > 0.63 && R() < 0.5) bloom.push({ p: [x, h, z], slope: [0, 0], h: 0.2 + 0.12 * R(), c: tone(mix(hex("#efe6d4"), hex("#d9c0dc"), R()), 0.95 + 0.2 * R()).map((v) => v ** 2.2) as V3, plume: 0 }); else tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.32 * (0.55 + 0.95 * n01(x / 4, z / 4, 16)), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
  }
  const hung: Shed[] = []; for (const t of TREES) if (t.kind === "maple" && Math.hypot(t.x, t.z) < 180) for (let i = 0; i < 26; i++) { const a = R() * TAU, r = t.h * 0.32 * Math.sqrt(R()); hung.push({ at: [t.x + r * Math.cos(a), t.y + t.h * lerp(0.45, 0.8, R()), t.z + r * Math.sin(a)], c: hex(["#f2c8c4", "#e3a3a6", "#fbe6dc"][i % 3]) }); }
  const big = flight(BIG), wings: Parameters<typeof mist>[0]["from"] = [];
  // cloud that runs off its wings as it comes up
  for (let i = 0; i < 90; i++) { const t = OUT - 0.5 + 3.4 * R() ** 1.3, j = big.at(t), k = 4 + Math.floor(R() * 18), p = j[k].p; if (p[1] < CLOUD - 8) continue; wings.push({ at: [p[0], p[1] - 1.5, p[2]], t, size: 5.5, rise: -7, go: [-6, 6], strength: 0.3 }); }
  for (const q of LEAVES_CLOUD) for (let i = 0; i < 6; i++) wings.push({ at: [q.p[0] + 5 * (R() - 0.5), q.p[1] - 1, q.p[2] + 5 * (R() - 0.5)], t: q.t + 0.2 * i, size: 4.4, rise: -4, strength: 0.26 });
  const W0 = by("town").at, S1 = by("spring").at, sd = sunAt(SUN.az, SUN.el), WATERS = { clear: "#6fb0b8", deep: "#2f7590", foam: "#f7fbff", sky: "#b9c4e0", sun: sd };
  return [
    cloudSea({ level: CLOUD, high: 27, size: 78, drift: [-5.5, 2.4], from: EYE0, facing: 2, half: 66, reach: [40, 7000], sun: SUN, area: [-900, -1300, 900, -340],
      calm: (x, z) => smooth(-6, 60, CLOUD - far(x, z)),
      stirred: [{ at: [UPAT[0], UPAT[2]], t: OUT, wide: 26 }, ...LEAVES_CLOUD.filter((q) => q.t > -2 && q.t < 15).slice(0, 5).map((q) => ({ at: [q.p[0], q.p[2]] as [number, number], t: q.t, wide: 9 }))],
      colours: { light: "#ffe2c4", warm: "#ee9a92", shade: "#7d86bc", deep: "#3f4e8c" }, power: 1.0 }),
    ray(BIG), ...LESS.map((q, i) => ray({ ...q, back: ["#33456b", "#3d3f66", "#2f4a66", "#3a3a5e", "#344a70"][i] })),
    grasses(tufts, { blades: 9, seg: 3, wide: 0.27, seed: 1, thick: 0.013, shadow: false }), grasses(bloom, { blades: 6, seg: 3, wide: 0.18, seed: 2, thick: 0.03, shadow: false }),
    cloths(WHO.flatMap((w, i) => { const b = y(w.x, w.z); return [{ at: [w.x, b + 1.44, w.z] as V3, turn: w.turn, colour: w.cloak, long: 1.4, top: 0.46, hem: 1.2, seed: 0.2 + 0.23 * i }]; })),
    // the stream through the village, and the pool on the hill of the spring
    rill({ ...WATERS, speed: 2.2, path: [[W0[0] + RUN[0][0] - 1, WATER, W0[2] + RUN[0][1] - 4, 2.6, 0.9], ...RUN.slice(0, 5).map(([x, z, r], i): [number, number, number, number, number] => [W0[0] + x, WATER, W0[2] + z, r + 0.5, [0.6, 0.12, 0.2, 0.14, 0.22][i]]), [EDGE[0] + 1.5, WATER, EDGE[2] - 3.7, 3.1, 0.3], [EDGE[0], WATER, EDGE[2], 3.3, 0.4], [EDGE[0] - 0.4, WATER - 0.35, EDGE[2] + 1, 3.3, 0.5]] }),
    rill({ ...WATERS, speed: 1.6, path: [[S1[0] - 1.2, POOL, S1[2] - 1.6, 1.6, 0.95], [S1[0] + 1.5, POOL, S1[2] + 2.5, 4.6, 0.4], [S1[0] + 5.4, POOL, S1[2] + 5.4, 2.2, 0.35], [SLIP[0], POOL, SLIP[2], 1.6, 0.95], [SLIP[0] + 0.6, POOL - 0.5, SLIP[2] + 0.5, 1.5, 1]] }),
    ...FALLS.map((f, i) => plunge({ top: f.top, foot: f.foot, wide: f.wide, a: f.a, out: f.out, clear: "#5f9fb4", shade: "#7fa6d6", white: "#f6faff", warm: "#ffcf9e", sun: sd, seed: 2 + i, left: [0.22, 1, 1][i], thick: [0, 0.22, 0.3][i] })),
    mist({ from: [...wings,
      // spray that hangs along the great fall, thicker the lower; where each strikes; and the cloud that gathers about the hill of the spring
      ...Array.from({ length: 13 }, (_, i) => { const u = 0.12 + 0.86 * (i / 12), f = FALLS[0]; return { at: [lerp(f.top[0], f.foot[0], Math.sqrt(u)), lerp(f.top[1], f.foot[1], u), lerp(f.top[2], f.foot[2], Math.sqrt(u)) + 2] as V3, every: 0.4, size: 3 + 11 * u, rise: -4, go: [-3, 1] as [number, number], strength: 0.1 + 0.16 * u }; }),
      ...[0, 1, 2, 3].map((i) => ({ at: [FALLS[1].foot[0] + 1.6 * (i % 2) - 0.8, WATER + 1, FALLS[1].foot[2] + i - 1.5] as V3, every: 0.5, size: 3, rise: 2.2, go: [2, 2] as [number, number], strength: 0.24 })), { at: [FALLS[2].foot[0], POOL + 0.6, FALLS[2].foot[2]] as V3, every: 0.5, size: 1.8, rise: 1.2, strength: 0.22 },
      ...Array.from({ length: 7 }, (_, i) => ({ at: [S1[0] - 13 + 3.4 * i, S1[1] + 19 + 2.5 * Math.sin(i * 2.1), S1[2] - 11 + 3 * Math.cos(i * 1.7)] as V3, every: 1.6, size: 7, rise: 0.6, go: [3, -1] as [number, number], strength: 0.17 })),
      ...ISLES.filter((o) => o.at[1] - o.deep < CLOUD + 12).map((o) => ({ at: [o.at[0], CLOUD + 5, o.at[2] + o.r * 0.4] as V3, every: 0.6, size: 13, rise: 3, strength: 0.14 }))], dark: "#a3a8d2", bright: "#ffe9da", light: () => 0.8, life: 4.4, most: 800 }),
    // where the cloud meets the mountains it is thin and hangs about their feet
    mist({ from: SHORE.map((p, i) => ({ at: p, every: 2.6 + (i % 5) * 0.2, size: 30 + 14 * n01(i * 3.1, 2, 71), rise: 1.5, go: [5, 0] as [number, number], strength: 0.3 })), dark: "#8f96c8", bright: "#f6d2cc", light: (p) => clamp(0.45 + 0.02 * (p[1] - CLOUD)), life: 11, most: 700 }),
    ...MILLS.map((q, i) => turning(q, 9 + 2.5 * i)),
    cloths([...flags(HEAD, LAND, 3.2, 2.2, -1), ...flags(MILL0, MILL1, 4, 4, 1)]),
    // five great birds in a line, that beat slowly: few and large, so that each can be followed
    beasts({ clips: EGRET, make: egret(1), tints: Array(5).fill("#4b4054"), sizes: [5.4, 5, 5.2, 4.7, 4.9], thin: true, shadow: false, swing: 0, smear: 0, at: craneAt }),
    mist({ from: SMOKE.map((q, i) => ({ at: q, every: 0.7 + 0.1 * (i % 3), size: 1.3, rise: 4.5, go: [-4, 1.5] as [number, number], strength: 0.2 })), dark: "#8f8aa6", bright: "#f3dcd4", light: () => 0.7, life: 5, most: 260 }),
    falling({ from: hung, size: 0.32, rest: { at: [0, 0], side: 1, ground: () => -140 }, blown: (t) => 1.6 * t, until: 21 }),
  ];
}

const scene: Stage = {
  name: "Loose hills",
  camera: { ...camera(5.5), fov: 50 },
  sun: { ...SUN, color: "#ffc896", power: 5.6, reach: 74, centre: [20, -6, -88] },
  sky: { top: "#3a5fa8", low: "#f3bfb4", glow: "#ffd9a8", glowPower: 0.7, clouds: 0.2, cloudColor: "#ffdcc8", cloudShade: "#a9a6cc" },
  ambient: { sky: "#9fb0e0", ground: "#8a86a8", power: 2.0 },
  air: { color: "#b4b8dc", glow: "#ffdcb4", density: 0.00085, base: CLOUD, fall: 85, start: 60, sky: 0.05, shafts: 0.0007 },
  ground: { wide: 0.32, y, far: 1700, fine: [420, 1300, 7], grain: 0.9, sheen: 0.4, beds: { colours: ["#8d7f86", "#9e9092", "#776c7a", "#aa9b98", "#857a84", "#93868c"], thick: 9, from: -60, reach: 1500, wild: true },
    colour: (x, z, h, sl) => { if (Math.hypot(x, z) > 60) return mix(mix(hex("#6f7862"), hex("#8b8090"), smooth(0.5, 1, sl)), hex("#f1e6ea"), smooth(10, 90, h + 60 * (n01(x / 40, z / 40, 25) - 0.5)) * smooth(1.7, 0.8, sl)); return mix(mix(mix(GRASS, DRY, n01(x / 5, z / 5, 21)), hex("#5d7038"), 0.5 * smooth(0.5, 0.75, n01(x / 13, z / 13, 22))), rockAt(x, h, z, 1.4), smooth(0.8, 1.3, sl)); } },
  grade: { exposure: 1.0, saturation: 1.12, contrast: 1.08, shadows: "#e4e6fa", lights: "#fff4e4", vignette: 0.3 },
  bloom: 1,
  build(s) {
    for (const o of [...ISLES, ...STONES, ...LOOSE]) s.add(isle(o, Math.hypot(o.at[0], o.at[2])), { tag: "isles" });
    const Q = rng(41), bridge = (a: V3, b: V3, sag: number) => ropeBridge(s, a, b, sag, Q, 0.02);
    bridge(HEAD, LAND, 3.2), bridge(MILL0, MILL1, 4), bridge(NEED0, NEED1, 3.4);
    s.add(handrail([OFF, ...OVER.at, IN], 1, 0.9), { tag: "rope" });
    { const Y = new Yard(310), T = [UP0, ...STAIR.at, UP1]; for (let i = 0; i < T.length - 1; i++) { const a = T[i], b = T[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], q = Math.min(1.2, l * 0.3); Y.stair([a[0] + u[0] * q, a[1] + 0.1, a[2] + u[1] * q], [b[0] - u[0] * q, b[1] + 0.1, b[2] - u[1] * q], 1.3); } s.add(Y.done(), { tag: "stair" }); }
    // the village: houses of wood on stone feet, steep red roofs, each at its own turn; the largest by the square
    const ROOF = [["#a8472f", "#b85a3a", "#94402e"], ["#9c5236", "#b0603e", "#8a4430"], ["#8c3f38", "#a34c3c", "#7c3832"]], WALL = [["#e6d9bf", "#d8c8a8", "#efe4cc"], ["#cbb08a", "#b89a74", "#d8bf98"], ["#dcd2c2", "#c8bca8", "#e8dfd0"]], smoke: V3[] = [];
    const HOUSES: [number, number, number, number, number, number][] = [[7, 20, -20, 6.4, 6.2, 1], [16, 17, -34, 5.4, 4.8, 0], [21, 6, -58, 5.6, 5.6, 1], [-2, 18, 8, 4.6, 4.2, 2], [-24, -4, 60, 4.6, 4.4, 1], [15, -6, -26, 6.8, 7.4, 0], [24, -9, -46, 5.2, 5.4, 2], [2, -12, 6, 5.4, 5.2, 1], [-6, -18, 24, 4.6, 4.4, 0], [12, -18, -12, 6, 7, 2], [19, -20, -30, 5, 5.6, 1], [-3, 27, 4, 4, 3.6, 0]];
    HOUSES.forEach(([x, z, turn, w, h, c], i) => { const Y = new Yard(200 + i, [-0.75, 0, 0.35]), p = onTop("town", x, z), k: Cabin = { at: [0, 0, 0], turn: 0, w, d: w * 0.86, h, rise: w * 0.62, gable: i % 3 !== 1, wall: WALL[c], roof: ROOF[(i * 2 + c) % 3], trim: "#6a4632", door: "#4c5f6a", detail: 1, over: 0.55, chimney: i % 2 ? [0.3, -0.3] : undefined, windows: [{ side: "front", u: -0.5, v: 0.42, s: 0.95, lit: i % 4 === 0 }, { side: "front", u: 0.5, v: 0.42, s: 0.95 }, ...(h > 5 ? [{ side: "front" as const, u: -0.4, v: 0.8, s: 0.9 }, { side: "front" as const, u: 0.4, v: 0.8, s: 0.9, lit: i % 3 === 0 }] : []), { side: "left", u: 0, v: 0.6, s: 0.9 }, { side: "right", u: 0.2, v: 0.6, s: 0.9 }] }; const top = Y.cabin(k); if (top) smoke.push([p[0] + top[0], p[1] + top[1], p[2] + top[2]]); s.add(Y.done(), { at: [p[0], p[1] - 0.25, p[2]], turn, tag: "houses" });
      // (stone feet, where the ground falls away under it)
      const f = new Mesh("solid", true); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube(f, { p: [[u * w * 0.45, -3, v * w * 0.38], [u * w * 0.45, 0.1, v * w * 0.38]], r: [0.55, 0.45], w: [0, 0] }, 6, () => hex("#8d8478")); s.add(f.done(), { at: [p[0], p[1] - 0.25, p[2]], turn, tag: "houses" }); });
    // the landing: a gate, a hut; the needle's tower; the mills; what stands on the far ones
    { const Y = new Yard(301, [-0.75, 0, 0.35]), o = by("landing"), p = onTop("landing", 0.5, -1.5); Y.cabin({ at: [0, 0, 0], turn: 0, w: 3.6, d: 3.2, h: 3, rise: 2.4, gable: true, wall: WALL[1], roof: ROOF[0], detail: 1, over: 0.6, windows: [{ side: "front", u: 0.4, v: 0.5, s: 0.8, lit: true }, { side: "left", u: 0, v: 0.5, s: 0.8 }] }); s.add(Y.done(), { at: [p[0], p[1] - 0.15, p[2]], turn: 12, tag: "houses" }); void o;
      const M = new Mason(5), q = onTop("needle", -0.6, -0.6); M.tower([q[0], q[1] - 1, q[2]], 20, 6.4, 15, { top: "wall", round: true }); const c = onTop("crown", 2, 0); M.hall([c[0], c[1] - 1, c[2] + 6], 11, 16), M.tower([c[0] - 17, c[1] - 3, c[2] + 5], 10, 9, 21, { top: "wall" }), M.tower([c[0] + 16, c[1] - 3, c[2] + 4], -10, 8, 27, { top: "dome", round: true }), M.tower([c[0] - 6, c[1] - 3, c[2] - 9], 0, 9, 34, { top: "wall" }); for (const [u, v, w] of [[-26, 10, 8], [25, 11, 9], [8, 19, 9], [-9, 18, 8]]) { const e = onTop("crown", u, v); M.house([e[0], e[1] - 1, e[2]], 6 * u, w, w * 0.8, 6); } const g = onTop("slab", 22, 4); M.tower([g[0], g[1] - 1, g[2]], 0, 9, 26, { top: "wall" }), M.tower([g[0] + 22, g[1] - 1, g[2] - 6], 0, 7, 16, { top: "wall" }), M.house([g[0] + 10, g[1] - 1, g[2] + 6], 10, 10, 8, 8), M.house([g[0] - 8, g[1] - 1, g[2] + 9], -14, 9, 8, 7); s.add(M.done(), { tag: "stone" }); }
    for (const [x, z, h, t] of MILLS) { const p = onTop("mills", x, z); s.add(mill(h, { sails: false }), { at: [p[0], p[1] - 0.4, p[2]], turn: t, tag: "mills" }); }
    { const Y = new Yard(302), p = onTop("mills", 3, 9); Y.cabin({ at: [0, 0, 0], turn: 0, w: 8, d: 6, h: 4, rise: 4.4, wall: WALL[1], roof: ROOF[1], detail: 0, over: 0.7, windows: [] }); s.add(Y.done(), { at: [p[0], p[1] - 0.2, p[2]], turn: -20, tag: "houses" }); }
    // gate posts at both ends of the first bridge, and lanterns on them
    { const Y = new Yard(303); for (const [c, t] of [[HEAD, 1], [LAND, 0]] as [V3, number][]) { const l = Math.hypot(LAND[0] - HEAD[0], LAND[2] - HEAD[2]), n: V3 = [-(LAND[2] - HEAD[2]) / l, 0, (LAND[0] - HEAD[0]) / l]; for (const e of [-1.15, 1.15]) { Y.pole([c[0] + n[0] * e, c[1] - 1, c[2] + n[2] * e], [c[0] + n[0] * e, c[1] + 3.5, c[2] + n[2] * e], 0.15, hex("#7a4a34")); Y.lantern([c[0] + n[0] * e * 0.8, c[1] + 2.6, c[2] + n[2] * e * 0.8], 1.6); } Y.pole([c[0] - n[0] * 1.6, c[1] + 3.1, c[2] - n[2] * 1.6], [c[0] + n[0] * 1.6, c[1] + 3.35, c[2] + n[2] * 1.6], 0.12, hex("#8a5a3c")); void t; } s.add(Y.done(), { tag: "gate" }); }
    SMOKE.push(...smoke);
    for (const t of TREES) { const d = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: d < 190 ? 1 : 0 })].flat().map((m) => dyed(m, DYE[t.kind])); for (const m of d < 175 ? dressed(parts, { seed: t.seed + 1, dist: d, full: 1.2 }) : parts) s.add(m, { at: [t.x, t.y - 0.2, t.z], lean: [0, -5 + 10 * n01(t.x, t.z, 9)], tree: { moss: 0.5 }, tag: "trees" }); }
    // an old pine at our own edge, that leans out over the drop
    for (const m of dressed([MODELS["painted-pine"](5, { h: 11.5, detail: 2 })].flat().map((q) => dyed(q, DYE.pine)), { seed: 9, dist: 14, full: 1.6 })) s.add(m, { at: [-13.6, y(-13.6, -4.4) - 0.3, -4.4], lean: [-9, -13], tree: { moss: 0.9 }, tag: "pine" });
    const R = rng(5); for (let i = 0; i < 20; i++) { const x = lerp(-13, 3.5, (i + R()) / 20), z = rim(x) + 0.2 - 0.5 * R(), k = 0.22 + 0.28 * R(); for (const q of [MODELS["painted-outcrop-limestone"](i + 3, { detail: 2 })].flat()) s.add({ ...q, colors: Float32Array.from(q.colors, (v, j) => Math.min(1, v * [1.5, 1.32, 1.36][j % 3])) }, { at: [x, y(x, z + 0.6) - 0.95 * k, z], scale: k, turn: 360 * R(), lean: [14 * (R() - 0.5), 14 * (R() - 0.5)], tint: ["#c8b8b0", "#b4a6a2", "#d2c4b6"][i % 3], tag: "rocks" }); }
  },
  flows,
  moving(s, t) {
    // three go over the bridge, one behind the other, a hand on the rope
    const L = Math.hypot(LAND[0] - HEAD[0], LAND[2] - HEAD[2]); [[0.3, 0], [0.365, 1], [0.47, 2]].forEach(([u0, i]) => { const u = u0 + (0.95 * t) / L, p = [0, 1, 2].map((k) => lerp(HEAD[k], LAND[k], u)) as V3; p[1] -= 3.2 * 4 * u * (1 - u) - 0.05; s.model("walker", 21 + i, { detail: 2, gait: "walk", phase: (((u * L) / 1.02) % 1 + 1) % 1, cloak: 1, pack: 1, lantern: 0, scarf: 1, coat: ["#a8432e", "#4c6f3a", "#c9962c"][i], head: "hood", staff: i === 2 ? 1 : 0, look: 0.1 }, { x: p[0], y: p[1], z: p[2], turn: (Math.atan2(-(LAND[2] - HEAD[2]), LAND[0] - HEAD[0]) * 180) / Math.PI, tag: "bridge folk" }); });
    const p = flight(BIG).place(t - 0.3); WHO.forEach((w, i) => { const up = Math.atan2(p[1] - 1.7, Math.hypot(p[0] - w.x, p[2] - w.z)); s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, look: clamp(up * 1.2, -0.3, 0.9), ...w.p }, { x: w.x, z: w.z, turn: turned(i, t), tag: "party" }); }); },
  film: { secs: SECS, camera, wind: (t) => 0.42 + 0.6 * PRESS(t), blow: [-0.75, 0.35] },
};
export default scene;
