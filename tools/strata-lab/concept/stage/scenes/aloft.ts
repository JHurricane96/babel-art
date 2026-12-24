// Loose hills over a sea of cloud, at sunrise. Pieces of the land hang in the air with their woods still on them, and their streams run over the edge and blow away. People live on them, and one can walk from our edge over them all to the land beyond. Out of the cloud below comes a great ray, cloud running off its wings; it swims up past the four, who stand
// at the edge of one of the hills, so near that the grass lies down under it, and goes on between the hills into the light, and lesser ones after it. At the left the cloud pours over a pass in the mountains. We look north (-z) and a little down.
import type { Cast, Stage, V3 } from "../stage";
import { EGRET, beasts, egret, type Now } from "../beasts";
import { cloths, grasses, type Live, type Tuft } from "../flow";
import { along } from "../flock";
import { falling, type Shed } from "../leaves";
import { mist } from "../river";
import { billow, churn, plunge, rill, spray } from "../streams";
import { DRY, GRASS, edgeOf, handrail, isle, planks, rockAt, type Isle } from "../isles";
import { BASIN, BRIDGES, FALL, HOIST, HOUSES, ISLES, OVER, OFF, IN, RUN, SPRING, TOWN, by, deckAt, footbridge, meadow, onTop, streetAt, upTown, waterAt, wholeWay, type Hang } from "../hills";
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
// ---- The loose hills themselves, the way over them and their water: ../hills.ts. Here only the crumbs that hang about them.
const TREAD = wholeWay().flatMap((w) => w.p), LOOSE: Isle[] = Array.from({ length: 13 }, (_, i) => { const R = rng(i + 70), o = ISLES[[0, 0, 1, 3, 5, 6, 7, 8, 0, 3][i % 10]], a = R() * TAU, r = o.r * (0.95 + 0.3 * R()), k = (0.03 + 0.09 * R() ** 1.6) * o.r + 0.5; return { at: [o.at[0] + Math.cos(a) * r, o.at[1] - o.deep * (0.1 + 0.7 * R()), o.at[2] + Math.sin(a) * r] as V3, r: k, deep: k * (0.6 + 1.7 * R()), seed: i + 90, swell: 0.1, block: R(), long: 0.65 + 0.8 * R() }; }).filter((q) => !(q.at[0] > -4 && q.at[0] < 40 && q.at[2] > -100) && !TREAD.some((p) => Math.hypot(p[0] - q.at[0], p[2] - q.at[2]) < q.r + 5) && Math.hypot(FALL.edge[0] + 4 * FALL.edgeDir[0] - q.at[0], FALL.edge[2] + 4 * FALL.edgeDir[1] - q.at[2]) > q.r + 9);

// ---- The great ray's way: up out of the cloud at the right, by us, between the hills and away.
const WAY = along([{ p: [-176, -116, -176], w: 1 }, { p: [-132, -88, -150], w: 1 }, { p: [-92, -56, -116], w: 1 }, { p: [-60, -26, -82], w: 1 }, { p: [-46, -4, -56], w: 1 }, { p: [-37, 13, -54], w: 1 }, { p: [-36, 28, -78], w: 1 }, { p: [-48, 43, -116], w: 1 }, { p: [-78, 57, -162], w: 1 }, { p: [-112, 70, -216], w: 1 }, { p: [-160, 86, -290], w: 1 }, { p: [-210, 104, -380], w: 1 }]),
  S0 = through([[-4, 22, 13], [0, 74, 13], [3, 112, 13.2], [9, 192, 13.6], [14, 262, 14.4], [21, 366, 15]]), BIG = { way: WAY, s: S0, size: 21, beat: 0.26, wide: 40, at: 0.1, rest: (t: number) => smooth(8.6, 10, t) * smooth(13.4, 11.8, t) }, OUT = (() => { const f = flight(BIG); let t = -3; while (t < 12 && f.place(t)[1] < CLOUD + 7) t += 0.05; return t; })(), UPAT = flight(BIG).place(OUT),
  LESS = ([[-34, 7.6, 12, 6, 0.42, 0.3], [-52, 6.4, -13, 1, 0.46, 0.8]] as const).map(([lag, size, side, high, beat, at]) => ({ way: WAY, s: (t: number) => S0(t) + lag + 3 * Math.sin(t * 0.5 + at * 9), size, beat, wide: 40, at, off: [side, high] as [number, number], rest: (t: number) => smooth(0.35, 0.8, Math.sin(t * 0.62 + at * 20)) })), LEAVES_CLOUD = LESS.map((q) => { const f = flight(q); let t = -4; while (t < 16 && f.place(t)[1] < CLOUD + 5) t += 0.05; return { t, p: f.place(t), size: q.size }; });
/** How hard its wings press the air down on us (0 to 1). */
const PRESS = (t: number) => { const p = flight(BIG).place(t); return Math.exp(-((Math.hypot(p[0] + 6, p[2] + 8) / 46) ** 2)); };

const YAW = through([[0, 20, 0], [4.5, 17], [8, 8], [11, -6], [14.5, -8], [20, 6, 0]]), UP = through([[0, -13, 0], [4.5, -11], [8.5, -6.5], [12, -2.4], [15, -2], [20, -5, 0]]), EYE0: V3 = [1.2, 6.4, 3.8], RISE = through([[0, 5.6, 0], [4, 4.6], [9.5, 0.2], [13, 0], [20, 0.3, 0]]);
const camera = (t: number) => { const e = smooth(0, SECS, t), a = YAW(t) * rad, b = UP(t) * rad, at: V3 = [EYE0[0] - 0.9 * e, EYE0[1] + RISE(t), EYE0[2] - 1.2 * e]; return { at, look: [at[0] + 20 * Math.sin(a) * Math.cos(b), at[1] + 20 * Math.sin(b), at[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 }; };
const WHO = [{ x: -7.0, z: -8.6, coat: "#7a2c20", cloak: "#c63a22", turn: 40, p: { head: "hood", staff: 1 } }, { x: -5.8, z: -7.6, coat: "#6a5228", cloak: "#dca02c", turn: 46, p: { head: "hood", staff: 0 } }, { x: -8.4, z: -8.2, coat: "#2c4460", cloak: "#2f6c9c", turn: 34, p: { head: "bare", staff: 0 } }, { x: -9.4, z: -6.9, coat: "#38502c", cloak: "#4c7c40", turn: 44, p: { head: "hood", staff: 1 } }] as { x: number; z: number; coat: string; cloak: string; turn: number; p: Record<string, string | number> }[];
/** They turn after it, each in its own time. */
const TURNED = WHO.map((w, i) => { const f = flight(BIG), l: number[] = []; let a = w.turn; for (let k = 0; k <= SECS * 30 + 2; k++) { const p = f.place(k / 30 - 0.3 - 0.15 * i); let d = Math.atan2(p[0] - w.x, -(p[2] - w.z)) / rad - a; d = ((d + 540) % 360) - 180; a += clamp(d, -40, 40) * 0.045; l.push(a); } return l; }), turned = (i: number, t: number) => { const u = clamp(t * 30, 0, SECS * 30), k = Math.floor(u); return lerp(TURNED[i][k], TURNED[i][k + 1], u - k); };

// ---- Trees on the hills: old, few, wind-bent; blossom on some.
const SMOKE: V3[] = [], MILLS = [[-14, 0.5, 15, 24], [7.5, -6, 13, 40]] as const;
/** A mill's sails, that turn: once round in so many seconds. */
const turning = ([x, z, h, turn]: readonly [number, number, number, number], round: number): Live => { const p = onTop("mills", x, z), a = turn * rad, X: V3 = [Math.cos(a), 0, -Math.sin(a)], Z: V3 = [Math.sin(a), 0, Math.cos(a)], b = hubOf(h), hub: V3 = [p[0] + X[0] * b[0] + Z[0] * b[2], p[1] - 0.4 + b[1], p[2] + X[2] * b[0] + Z[2] * b[2]]; return rigged({ rest: [{ p: b, x: [1, 0, 0], y: [0, 1, 0] }], at: (t) => { const w = (-t / round) * TAU, c = Math.cos(w), s = Math.sin(w); return [{ p: hub, x: [X[0] * c, s, X[2] * c], y: [-X[0] * s, c, -X[2] * s] }]; }, solid: [{ mesh: sails(h), bind: () => [0, 0, 0] }], shadow: false, tint: "vColor.rgb = color;" }); };
/** Small flags along a bridge's rope, on its side toward us. */
const flags = (q: Hang, every: number, side: number) => { const { a, b } = q, L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(L / every), h = q.wide / 2; return Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, w = Math.abs(u * 2 - 1), p = deckAt(q, u); return { at: [p[0] - ((b[2] - a[2]) / L) * h * side, p[1] + 1.05 + 0.5 * w ** 4, p[2] + ((b[0] - a[0]) / L) * h * side] as V3, turn: (Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180) / Math.PI + 90, colour: ["#c8492f", "#efe2c4", "#d99a3a"][i % 3], long: 0.75, top: 0.42, hem: 0.36, seed: 0.1 + 0.37 * i }; }); };
const DYE: Record<string, string[]> = { pine: ["#23402f", "#3d6242", "#688a52", "#a3b36a"], maple: ["#8a3f52", "#bc6474", "#e09a9c", "#f6cfc4"], birch: ["#5d6f32", "#8d9c42", "#bfc45c", "#e4e09a"], cypress: ["#1f3a30", "#34584a", "#5a7c5c", "#90a474"] }, lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2],
  dyed = (d: MeshData, cs: string[]): MeshData => { if (d.kind !== "foliage") return d; const o = Float32Array.from(d.colors), c = cs.map(hex); for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); } return { ...d, colors: o }; };
export interface Tree { x: number; y: number; z: number; kind: string; h: number; seed: number }
export const TREES: Tree[] = (() => { const l: Tree[] = [], put = (n: string, x: number, z: number, kind: string, h: number, seed: number) => { const p = onTop(n, x, z); l.push({ x: p[0], y: p[1], z: p[2], kind, h, seed }); }, R = rng(17), strew = (n: string, k: number, h: [number, number], kinds: string[], gap: number, ok: (x: number, z: number) => boolean = () => true) => { const o = by(n), mine: [number, number][] = []; for (let i = 0, q = 0; q < 900 && i < k; q++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.86 * edgeOf(o, a), x = r * Math.cos(a), z = r * Math.sin(a); if (!ok(x, z) || mine.some(([u, v]) => Math.hypot(u - x, v - z) < gap)) continue; mine.push([x, z]); put(n, x, z, kinds[Math.floor(R() * kinds.length)], lerp(h[0], h[1], R()), i + o.seed * 7); i++; } };
  // one great old tree in the village, blossom by its water; elsewhere each hill has its own
  put("town", 6.4, 13.2, "maple", 14, 3), put("town", -28, 2.5, "birch", 9, 6), put("town", 22.5, 5.6, "pine", 9, 8), put("town", 14, 25.5, "pine", 8, 9), put("town", -1.5, -29.5, "cypress", 13, 10), put("town", 27, -24.8, "cypress", 15, 11), put("town", -24, 21, "maple", 6, 12), put("town", -5, 26, "birch", 7, 13);
  put("spring", 7.5, 4.5, "maple", 9, 21), put("spring", -9.5, 6.5, "pine", 9, 22), put("spring", 5, -8, "pine", 7, 23); put("landing", -5.4, 2.2, "birch", 6, 33); put("needle", 3, 2.6, "pine", 7, 41);
  put("mills", -25, -5, "pine", 9, 51), put("mills", -4, 17, "birch", 8, 52), put("mills", 26, -15, "pine", 11, 53); put("head", -14, 17, "pine", 15, 61), put("head", -20, -9, "pine", 12, 62), put("head", 2, 21, "cypress", 17, 63), put("head", 11, 17, "pine", 18, 64), put("head", 20, 18, "pine", 14, 65);
  strew("wood", 46, [12, 24], ["pine", "cypress", "pine"], 4.4); strew("crown", 9, [10, 16], ["maple", "pine"], 7); strew("slab", 8, [9, 14], ["pine"], 9, (x) => x < -20);
  return l; })();
/** The water's three falls: over the edge for good, from the high hill to the village, and out of the rock. Each leaves its lip level and comes down by its weight. */
const ang = (d: [number, number]) => Math.atan2(d[1], d[0]), FALLS = [
  { top: FALL.edge, foot: [FALL.edge[0] - 1.5, CLOUD - 4, FALL.edge[2] + 0.6] as V3, wide: 7, a: ang(FALL.edgeDir), out: 6.5, left: 0.22, thick: 0 },
  { top: FALL.lip, foot: [FALL.lip[0] - 0.4, FALL.hit[1] - 0.6, FALL.lip[2]] as V3, wide: 4.6, a: ang(FALL.lipDir), out: 5.2, left: 0.8, thick: 0.12 },
  { top: FALL.spout, foot: [FALL.spout[0], FALL.pool, FALL.spout[2]] as V3, wide: 2.4, a: ang(FALL.spoutDir), out: 3, left: 0.95, thick: 0.3 },
];

/** The birds' way: in at the right, over the mills, up across the gold about the sun and out over the top, before the ray comes. Dark on the brightest of the sky: that is where a bird reads. */
const CRANES = (() => { const q = (az: number, el: number, d: number): { p: V3; w: number } => ({ p: [d * Math.sin(az * rad), 6 + d * Math.tan(el * rad), -d * Math.cos(az * rad)], w: 1 }); return along([q(74, 1, 150), q(62, 4, 140), q(50, 7.5, 130), q(39, 10, 122), q(30, 13.5, 115), q(22, 19, 108), q(14, 26, 100)]); })();
const craneAt = (i: number, t: number): Now => { const T = CRANES.table, k = Math.ceil(i / 2), side = i % 2 ? 1 : -1, s = 34 + 10.5 * t - 8 * k, at = (q: number): V3 => { const u = clamp(q / CRANES.long) * (T.length - 1), j = Math.min(T.length - 2, Math.floor(u)); return [0, 1, 2].map((c) => lerp(T[j].p[c], T[j + 1].p[c], u - j)) as V3; }, a = at(s), b = at(s + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, out = side * 6 * k; return { p: [a[0] - ((b[2] - a[2]) / l) * out, a[1] + 0.5 * Math.sin(t * 0.8 + i) + 0.3 * k, a[2] + ((b[0] - a[0]) / l) * out], go: norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), clip: 0, u: 0.8 * t + 0.16 * k + 0.05 * i }; };
/** The hoist's basket on its way up to the spring, someone in it, swinging a little. */
const hoisted = (): Live => { const Y = new Yard(320), g = hex("#a07c4c"); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = ((i + 1) / 8) * TAU, q = (k: number, y: number, r: number): V3 => [Math.cos(k) * r, y, Math.sin(k) * r]; Y.pole(q(a, 0, 0.72), q(a, 1.05, 0.95), 0.07, tone(g, 0.8)); for (const [y, r] of [[0.06, 0.74], [0.35, 0.8], [0.68, 0.87], [1.02, 0.95]]) Y.pole(q(a, y, r), q(b, y, r), 0.13, tone(g, 0.8 + 0.3 * (y % 0.5))); } for (const e of [0, 1, 2, 3]) Y.pole([Math.cos(e * 1.571) * 0.9, 1.05, Math.sin(e * 1.571) * 0.9], [0, 3.2, 0], 0.035, hex("#cbb48c")); const who = [MODELS["walker"](7, { detail: 1, gait: "stand", cloak: 1, pack: 1, coat: "#b8402a", head: "hood", look: 0.3 })].flat(); const low = onTop("town", ...HOIST.foot)[1] + 0.6;
  return rigged({ rest: [{ p: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0] }], at: (t) => { const k = 0.045 * Math.sin(t * 0.9), h = lerp(low, HOIST.tip[1] - 4, smooth(-22, 34, t)); return [{ p: [HOIST.tip[0] + (HOIST.tip[1] - h) * k * 0.12, h, HOIST.tip[2]], x: [Math.cos(k), Math.sin(k), 0], y: [-Math.sin(k), Math.cos(k), 0] }]; }, solid: [...Y.done(), ...who].filter((m) => m.kind === "solid").map((m) => ({ ...m, positions: m.positions.map((v) => v * 1.35) })).map((mesh) => ({ mesh, bind: () => [0, 0, 0] as V3 })), shadow: false, tint: "vColor.rgb = color;" }); };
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
  const near: Tuft[] = []; { const o = by("landing"), g = meadow(3, { gold: 0.55, dark: 0.6 }); for (let i = 0; i < 9000 && near.length < 2300; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.95 * edgeOf(o, a), x = r * Math.cos(a), z = r * Math.sin(a), p = onTop("landing", x, z); if (TREAD.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 1.25) || Math.hypot(x + 2.9, z + 1.6) < 2.7) continue; const poppy = n01(x / 2.2, z / 2.2, 92) > 0.6 && R() < 0.35; near.push({ p, slope: [0, 0], h: (0.3 + 0.55 * n01(x / 2.4, z / 2.4, 93)) * (poppy ? 1.1 : 1), c: (poppy ? hex(R() < 0.6 ? "#b4523a" : "#d8c49a") : tone(mix(g(x, z), hex("#6a7446"), 0.35), 0.95 + 0.45 * R())).map((v) => v ** 2.2) as V3, plume: 0 }); } }
  const wild: Tuft[] = []; { const o = by("town"), g = meadow(1, { gold: 1, dark: 0.5 }); for (let i = 0; i < 30000 && wild.length < 1900; i++) { const a = R() * TAU, r = (1 - 0.75 * R() ** 1.5) * 0.965 * edgeOf(o, a), x = r * Math.cos(a), z = r * Math.sin(a); if (z < -6 && x < 0) continue; if (waterAt(x, z).d < 5 || streetAt(x, z).d < 2 || HOUSES.some((h) => Math.hypot(h[0] - x, h[1] - z) < h[3] * 0.72) || n01(x / 4, z / 4, 94) < 0.5) continue; wild.push({ p: onTop("town", x, z), slope: [0, 0], h: 0.5 + 0.9 * n01(x / 3, z / 3, 95), c: tone(mix(g(x, z), hex("#5e6242"), 0.5), 0.95 + 0.45 * R()).map((v) => v ** 2.2) as V3, plume: 0 }); } }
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
    grasses(near, { blades: 7, seg: 3, wide: 0.34, seed: 3, thick: 0.045, shadow: false }), grasses(wild, { blades: 6, seg: 2, wide: 0.8, seed: 4, thick: 0.13, shadow: false }),
    cloths(WHO.flatMap((w, i) => { const b = y(w.x, w.z); return [{ at: [w.x, b + 1.44, w.z] as V3, turn: w.turn, colour: w.cloak, long: 1.4, top: 0.46, hem: 1.2, seed: 0.2 + 0.23 * i }]; })),
    // the basin under the high fall, all white water; the rapids by which it leaves; then the stream, and the lip
    churn({ hit: FALL.hit, r: 11, wide: 5.5, clear: "#8fc4c4", deep: "#2c6c82", foam: "#f4f8ff", sky: "#b9c4e0", warm: "#ffcf9e", sun: sd }),
    spray({ from: [{ at: FALL.hit, ring: 2.4, up: 19, out: 5.5, n: 66, size: 1.6 }, { at: [FALL.hit[0], FALL.hit[1], FALL.hit[2]], ring: 3.4, up: 11.5, out: 6, n: 112, size: 1.3 }, { at: [W0[0] - 14.2, W0[1] + 2.7, W0[2] - 1], ring: 2, up: 3.8, out: 1.4, n: 50, size: 0.3 }, { at: [FALL.spout[0] + 1.2, FALL.pool, FALL.spout[2] + 2.6], ring: 0.8, up: 4, out: 1.6, n: 40, size: 0.3 }], white: "#fbfdff", shade: "#8296d0", warm: "#ffcf9e", sun: sd, wind: [-1.6, 0.7] }),
    rill({ ...WATERS, speed: 4.2, path: [[W0[0] - 14.8, W0[1] + 3.12, W0[2] - 5.4, 5.2, 1], ...RUN.slice(1, 6).map(([x, z, r, l], i): [number, number, number, number, number] => [W0[0] + x, W0[1] + l, W0[2] + z, r + 0.7, [1, 0.85, 0.5, 0.3, 0.3][i]]), [FALL.edge[0] - 1.6 * FALL.edgeDir[0], FALL.edge[1], FALL.edge[2] - 1.6 * FALL.edgeDir[1], 3.5, 0.34], [FALL.edge[0], FALL.edge[1] - 0.05, FALL.edge[2], 3.5, 0.42], [FALL.edge[0] + FALL.edgeDir[0], FALL.edge[1] - 0.35, FALL.edge[2] + FALL.edgeDir[1], 3.5, 0.5]] }),
    rill({ ...WATERS, speed: 1.6, path: [[S1[0] + 0.4, FALL.pool, S1[2] + 1, 2, 0.95], [S1[0] + 1.2, FALL.pool, S1[2] + 4, 4.6, 0.5], [S1[0] + 2, FALL.pool, S1[2] + 8, 2.4, 0.35], [FALL.lip[0], FALL.pool, FALL.lip[2], 2.3, 0.7], [FALL.lip[0] + 0.8 * FALL.lipDir[0], FALL.pool - 0.35, FALL.lip[2] + 0.8 * FALL.lipDir[1], 2.3, 0.8]] }),
    ...FALLS.map((f, i) => plunge({ ...f, clear: "#5f9fb4", shade: "#7fa6d6", white: "#f6faff", warm: "#ffcf9e", sun: sd, seed: 2 + i })),
    // what a fall of fifty metres makes of itself: heaps of spray that boil up from the basin, higher than the houses, and drift off over the edge toward us
    billow({ at: [FALL.hit[0], FALL.hit[1] + 0.6, FALL.hit[2]], r: 9, high: 17, n: 84, size: 4.6, life: 5, dark: "#6b7abc", bright: "#f6e4dc", sun: sd, wind: [-1.8, 0.8], thick: 0.27 }),
    mist({ from: [0.4, 0.62, 0.82].map((u) => ({ at: [FALL.lip[0] + 5 * FALL.lipDir[0] * Math.sqrt(u), lerp(FALL.lip[1], FALL.hit[1], u), FALL.lip[2] + 5 * FALL.lipDir[1] * Math.sqrt(u)] as V3, every: 0.45, size: 2.2 + 2.6 * u, rise: -6, go: [-2.5, 0.8] as [number, number], strength: 0.12 })), dark: "#9aa6d4", bright: "#fbe9dc", light: () => 0.7, life: 3.6, most: 60 }),
    mist({ from: [...wings,
      // spray that hangs along the great fall, thicker the lower; where each strikes; and the cloud that gathers about the hill of the spring
      ...Array.from({ length: 13 }, (_, i) => { const u = 0.12 + 0.86 * (i / 12), f = FALLS[0]; return { at: [lerp(f.top[0], f.foot[0], Math.sqrt(u)), lerp(f.top[1], f.foot[1], u), lerp(f.top[2], f.foot[2], Math.sqrt(u)) + 2] as V3, every: 0.4, size: 3 + 11 * u, rise: -4, go: [-3, 1] as [number, number], strength: 0.1 + 0.16 * u }; }),
      ...Array.from({ length: 7 }, (_, i) => ({ at: [S1[0] - 13 + 3.4 * i, S1[1] + 23 + 2.5 * Math.sin(i * 2.1), S1[2] - 11 + 3 * Math.cos(i * 1.7)] as V3, every: 1.6, size: 7, rise: 0.6, go: [3, -1] as [number, number], strength: 0.17 })),
      ...ISLES.filter((o) => o.at[1] - o.deep < CLOUD + 12).map((o) => ({ at: [o.at[0], CLOUD + 5, o.at[2] + o.r * 0.4] as V3, every: 0.6, size: 13, rise: 3, strength: 0.14 }))], dark: "#a3a8d2", bright: "#ffe9da", light: () => 0.8, life: 4.4, most: 800 }),
    // where the cloud meets the mountains it is thin and hangs about their feet
    mist({ from: SHORE.map((p, i) => ({ at: p, every: 2.6 + (i % 5) * 0.2, size: 30 + 14 * n01(i * 3.1, 2, 71), rise: 1.5, go: [5, 0] as [number, number], strength: 0.3 })), dark: "#8f96c8", bright: "#f6d2cc", light: (p) => clamp(0.45 + 0.02 * (p[1] - CLOUD)), life: 11, most: 700 }),
    ...MILLS.map((q, i) => turning(q, 9 + 2.5 * i)),
    cloths([...flags(BRIDGES.edge, 2.2, -1), ...flags(BRIDGES.mills, 3.4, 1), ...flags(BRIDGES.home, 4, 1)]),
    hoisted(),
    // five great birds in a line, that beat slowly: few and large, so that each can be followed
    beasts({ clips: EGRET, make: egret(1), tints: Array(5).fill("#4b4054"), sizes: [5.4, 5, 5.2, 4.7, 4.9], thin: true, shadow: false, swing: 0, smear: 0, at: craneAt }),
    mist({ from: SMOKE.map((q, i) => ({ at: q, every: 0.7 + 0.1 * (i % 3), size: 1.3, rise: 4.5, go: [-4, 1.5] as [number, number], strength: 0.2 })), dark: "#8f8aa6", bright: "#f3dcd4", light: () => 0.7, life: 5, most: 260 }),
    falling({ from: hung, size: 0.32, rest: { at: [0, 0], side: 1, ground: () => -140 }, blown: (t) => 1.6 * t, until: 21 }),
  ];
}

const scene: Stage = {
  name: "Loose hills",
  camera: { ...camera(5.5), fov: 50, near: 1.2 },
  sun: { ...SUN, color: "#ffc896", power: 5.6, reach: 74, centre: [20, -6, -88] },
  sky: { top: "#3a5fa8", low: "#f3bfb4", glow: "#ffd9a8", glowPower: 0.7, clouds: 0.2, cloudColor: "#ffdcc8", cloudShade: "#a9a6cc" },
  ambient: { sky: "#9fb0e0", ground: "#8a86a8", power: 2.0 },
  air: { color: "#b4b8dc", glow: "#ffdcb4", density: 0.00085, base: CLOUD, fall: 85, start: 60, sky: 0.05, shafts: 0.0007 },
  ground: { wide: 0.32, y, far: 1700, fine: [420, 1300, 7], grain: 0.9, sheen: 0.4, beds: { colours: ["#8d7f86", "#9e9092", "#776c7a", "#aa9b98", "#857a84", "#93868c"], thick: 9, from: -60, reach: 1500, wild: true },
    colour: (x, z, h, sl) => { if (Math.hypot(x, z) > 60) return mix(mix(hex("#6f7862"), hex("#8b8090"), smooth(0.5, 1, sl)), hex("#f1e6ea"), smooth(10, 90, h + 60 * (n01(x / 40, z / 40, 25) - 0.5)) * smooth(1.7, 0.8, sl)); return mix(mix(mix(GRASS, DRY, n01(x / 5, z / 5, 21)), hex("#5d7038"), 0.5 * smooth(0.5, 0.75, n01(x / 13, z / 13, 22))), rockAt(x, h, z, 1.4), smooth(0.8, 1.3, sl)); } },
  grade: { exposure: 1.0, saturation: 1.12, contrast: 1.08, shadows: "#e4e6fa", lights: "#fff4e4", vignette: 0.3 },
  bloom: 1,
  build(s) {
    for (const o of [...ISLES, ...OVER.stones, ...OVER.crumbs, ...LOOSE]) s.add(isle(o, Math.hypot(o.at[0], o.at[2])), { tag: "isles" });
    const Q = rng(41); for (const q of Object.values(BRIDGES)) ropeBridge(s, q.a, q.b, q.sag, Q, 0.02, q.wide);
    ropeBridge(s, onTop("spring", -12, -6), onTop("needle", 6.4, 3), 5, Q, 0.05);
    { const T = [OFF, ...OVER.at, IN], reach = [0.2, ...OVER.stones.map((o) => o.r * 0.72), 0.2]; s.add(planks(T, reach, 2.4, 9), { tag: "planks" }); for (const e of [-1, 1]) s.add(handrail(T, e, 1.2), { tag: "rope" }); }
    // the footbridge over the stream, arched, with rails; the hoist's arm and its ropes
    { const Y = new Yard(311), q = footbridge, n = 16, L = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]), side = [-(q.b[2] - q.a[2]) / L, (q.b[0] - q.a[0]) / L], at = (u: number, off: number, up: number): V3 => { const p = deckAt(q, u); return [p[0] + side[0] * off, p[1] + up, p[2] + side[1] * off]; }; for (const e of [-1.25, 1.25]) for (let i = 0; i < n; i++) { Y.pole(at(i / n, e, -0.12), at((i + 1) / n, e, -0.12), 0.17, hex("#6a4632")); Y.pole(at(i / n, e, 1.05), at((i + 1) / n, e, 1.05), 0.08, hex("#8c5a3c")); if (i % 3 === 0 || i === n - 1) Y.pole(at((i + 0.5) / n, e, -0.3), at((i + 0.5) / n, e, 1.12), 0.08, hex("#7a4a34")); } for (let i = 0; i <= 26; i++) Y.pole(at(i / 26, -1.4, 0), at(i / 26, 1.4, 0), 0.15, tone(hex("#a07c54"), 0.8 + 0.35 * Q()));
      const { root, tip } = HOIST, d = [tip[0] - root[0], tip[2] - root[2]], k = Math.hypot(d[0], d[1]), r = [-d[1] / k, d[0] / k], low = onTop("town", ...HOIST.foot); for (const e of [-1.1, 1.1]) Y.pole([root[0] + r[0] * e, root[1] - 0.6, root[2] + r[1] * e], [tip[0], tip[1], tip[2]], 0.2, hex("#6a4632")), Y.pole([root[0] + r[0] * e, root[1] - 0.6, root[2] + r[1] * e], [root[0], root[1] + 4.4, root[2]], 0.17, hex("#7a4a34")); Y.pole([root[0], root[1] + 4.4, root[2]], tip, 0.06, hex("#cbb48c")); Y.pole([root[0], root[1] + 4.4, root[2]], [root[0] - d[0], root[1] - 0.5, root[2] - d[1]], 0.06, hex("#cbb48c"));
      for (const e of [-0.12, 0.12]) Y.pole([tip[0] + e, tip[1], tip[2]], [low[0] + e, low[1], low[2]], 0.05, hex("#cbb48c")); for (let i = 0; i < 7; i++) Y.pole([low[0] - 1.6, low[1] + 0.15, low[2] - 1.5 + 0.5 * i], [low[0] + 1.6, low[1] + 0.15, low[2] - 1.5 + 0.5 * i], 0.2, hex("#8a6642")); s.add(Y.done(), { tag: "hoist" }); }
    // the village: houses of wood on stone feet, steep red roofs, each at its own turn; the largest by the square
    const ROOF = [["#a8472f", "#b85a3a", "#94402e"], ["#9c5236", "#b0603e", "#8a4430"], ["#8c3f38", "#a34c3c", "#7c3832"]], WALL = [["#e6d9bf", "#d8c8a8", "#efe4cc"], ["#cbb08a", "#b89a74", "#d8bf98"], ["#dcd2c2", "#c8bca8", "#e8dfd0"]], smoke: V3[] = [];
    HOUSES.forEach(([x, z, turn, w, h, c], i) => { const Y = new Yard(200 + i, [-0.75, 0, 0.35]), p = onTop("town", x, z), k: Cabin = { at: [0, 0, 0], turn: 0, w, d: w * 0.86, h, rise: w * 0.62, gable: i % 3 !== 1, wall: WALL[c], roof: ROOF[(i * 2 + c) % 3], trim: "#6a4632", door: "#4c5f6a", detail: 1, over: 0.55, chimney: i % 2 ? [0.3, -0.3] : undefined, windows: [...([[[0.58, 0.42], [-0.05, 0.82]], [[0.62, 0.42], [0.62, 0.8]], [[-0.58, 0.42], [0.42, 0.8]], [[0.6, 0.42], [-0.6, 0.62], [-0.6, 0.86]]][i % 4] as [number, number][]).map(([u, v], j) => ({ side: "front" as const, u, v, s: 0.95, lit: (i * 3 + j) % 4 === 0 })), { side: "left", u: 0, v: 0.6, s: 0.9 }, { side: "right", u: 0.2, v: 0.6, s: 0.9 }] }; const top = Y.cabin(k); if (top) smoke.push([p[0] + top[0], p[1] + top[1], p[2] + top[2]]); s.add(Y.done(), { at: [p[0], p[1] - 0.25, p[2]], turn, tag: "houses" });
      // (stone feet, where the ground falls away under it)
      const f = new Mesh("solid", true); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube(f, { p: [[u * w * 0.45, -3, v * w * 0.38], [u * w * 0.45, 0.1, v * w * 0.38]], r: [0.55, 0.45], w: [0, 0] }, 6, () => hex("#8d8478")); s.add(f.done(), { at: [p[0], p[1] - 0.25, p[2]], turn, tag: "houses" }); });
    // the landing: a gate, a hut; the needle's tower; the mills; what stands on the far ones
    { const Y = new Yard(301, [-0.75, 0, 0.35]), o = by("landing"), p = onTop("landing", -2.9, -1.6); Y.cabin({ at: [0, 0, 0], turn: 0, w: 3.6, d: 3.2, h: 3, rise: 2.4, gable: true, wall: WALL[1], roof: ROOF[0], detail: 1, over: 0.6, windows: [{ side: "front", u: 0.4, v: 0.5, s: 0.8, lit: true }, { side: "left", u: 0, v: 0.5, s: 0.8 }] }); s.add(Y.done(), { at: [p[0], p[1] - 0.15, p[2]], turn: 12, tag: "houses" }); void o;
      const M = new Mason(5), q = onTop("needle", -0.6, -0.6); M.tower([q[0], q[1] - 1, q[2]], 20, 6.4, 15, { top: "wall", round: true }); const c = onTop("crown", 2, 0); M.hall([c[0], c[1] - 1, c[2] + 6], 11, 16), M.tower([c[0] - 17, c[1] - 3, c[2] + 5], 10, 9, 21, { top: "wall" }), M.tower([c[0] + 16, c[1] - 3, c[2] + 4], -10, 8, 27, { top: "dome", round: true }), M.tower([c[0] - 6, c[1] - 3, c[2] - 9], 0, 9, 34, { top: "wall" }); for (const [u, v, w] of [[-26, 10, 8], [25, 11, 9], [8, 19, 9], [-9, 18, 8]]) { const e = onTop("crown", u, v); M.house([e[0], e[1] - 1, e[2]], 6 * u, w, w * 0.8, 6); } const g = onTop("slab", 22, 4); M.tower([g[0], g[1] - 1, g[2]], 0, 9, 26, { top: "wall" }), M.tower([g[0] + 22, g[1] - 1, g[2] - 6], 0, 7, 16, { top: "wall" }), M.house([g[0] + 10, g[1] - 1, g[2] + 6], 10, 10, 8, 8), M.house([g[0] - 8, g[1] - 1, g[2] + 9], -14, 9, 8, 7); s.add(M.done(), { tag: "stone" }); }
    for (const [x, z, h, t] of MILLS) { const p = onTop("mills", x, z); s.add(mill(h, { sails: false }), { at: [p[0], p[1] - 0.4, p[2]], turn: t, tag: "mills" }); }
    { const Y = new Yard(302), p = onTop("mills", 21, -7.5); Y.cabin({ at: [0, 0, 0], turn: 0, w: 8, d: 6, h: 4, rise: 4.4, wall: WALL[1], roof: ROOF[1], detail: 0, over: 0.7, windows: [] }); s.add(Y.done(), { at: [p[0], p[1] - 0.2, p[2]], turn: -20, tag: "houses" }); }
    // gate posts at both ends of the first bridge, and lanterns on them
    { const Y = new Yard(303); for (const [c, t] of [[BRIDGES.edge.a, 1], [BRIDGES.edge.b, 0]] as [V3, number][]) { const { a: HEAD, b: LAND } = BRIDGES.edge, l = Math.hypot(LAND[0] - HEAD[0], LAND[2] - HEAD[2]), n: V3 = [-(LAND[2] - HEAD[2]) / l, 0, (LAND[0] - HEAD[0]) / l]; for (const e of [-1.55, 1.55]) { Y.pole([c[0] + n[0] * e, c[1] - 1, c[2] + n[2] * e], [c[0] + n[0] * e, c[1] + 3.5, c[2] + n[2] * e], 0.15, hex("#7a4a34")); Y.lantern([c[0] + n[0] * e * 0.8, c[1] + 2.6, c[2] + n[2] * e * 0.8], 1.6); } Y.pole([c[0] - n[0] * 2, c[1] + 3.1, c[2] - n[2] * 2], [c[0] + n[0] * 2, c[1] + 3.35, c[2] + n[2] * 2], 0.12, hex("#8a5a3c")); void t; } s.add(Y.done(), { tag: "gate" }); }
    SMOKE.push(...smoke);
    { const R = rng(77), put = (x: number, z: number, k: number, up: number, i: number) => { for (const q of [MODELS["painted-boulder-granite"](i + 40, { detail: 1 })].flat()) s.add(q, { at: [TOWN[0] + x, up, TOWN[2] + z], scale: k, turn: 360 * R(), lean: [16 * (R() - 0.5), 16 * (R() - 0.5)], tint: ["#5a5a62", "#6b676a", "#4c5058"][i % 3], tag: "wet rocks" }); };
      for (let i = 0; i < 15; i++) { const a = 1.95 + (i / 15) * (TAU - 0.75) + 0.2 * R(), r = BASIN[2] + 0.3 + 2.6 * R(), x = BASIN[0] + r * Math.cos(a), z = BASIN[1] + r * Math.sin(a); if (Math.hypot(x, z) > 0.93 * edgeOf(by("town"), Math.atan2(z, x))) continue; put(x, z, 0.5 + 1.1 * R() ** 2, onTop("town", x, z)[1] - 0.3 - 0.5 * R(), i); }
      [[-19.5, -7, 1.5], [-12, -5.8, 1.7], [-16.2, -4.8, 1.1], [-8.4, -9.4, 1.5], [-18.6, -3.6, 0.8], [-10.8, -1.8, 0.9], [-13.8, 0.6, 0.55], [-15.4, 3.6, 0.7], [-7.6, 4.6, 0.6], [-11.6, 6.2, 0.4], [-16.4, 9.6, 0.5]].forEach(([x, z, k], i) => put(x, z, k, TOWN[1] + 2.6 - 0.12 * (z + 3) - 0.3 * k, 20 + i)); }
    for (const t of TREES) { const d = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: d < 190 ? 1 : 0 })].flat().map((m) => dyed(m, DYE[t.kind])); for (const m of d < 175 ? dressed(parts, { seed: t.seed + 1, dist: d, full: 1.2 }) : parts) s.add(m, { at: [t.x, t.y - 0.2, t.z], lean: [0, -5 + 10 * n01(t.x, t.z, 9)], tree: { moss: 0.5 }, tag: "trees" }); }
    { const R = rng(23), B = [["#6f9450", "#9cb85a", "#ccd274"], ["#96783f", "#c89c48", "#ecc668"], ["#7c9860", "#aebc72", "#f0e2c8"]], shrub = (n: string, x: number, z: number, k: number, c: number) => { const p = onTop(n, x, z); for (const m of bush(Math.floor(R() * 900), k, B[c], Math.hypot(p[0], p[2]))) s.add(m, { at: [p[0], p[1] - 0.15, p[2]], turn: 360 * R(), tag: "bushes" }); };
      for (const [x, z, k, c] of [[-6.2, 2.4, 1.2, 0], [-5.6, 0.2, 0.9, 2], [3.2, 5.2, 1, 1], [6, -1.4, 1.1, 0], [-0.4, -5.6, 1, 1]]) shrub("landing", x, z, k, c);
      for (let i = 0, q = 0; q < 3000 && i < 30; q++) { const a = R() * TAU, r = (0.55 + 0.4 * R()) * edgeOf(by("town"), a), x = r * Math.cos(a), z = r * Math.sin(a); if (waterAt(x, z).d < 5.5 || Math.hypot(x - BASIN[0], z - BASIN[1]) < 16 || streetAt(x, z).d < 2.8 || Math.abs(upTown(x, z) - 7.5) < 1.6 || HOUSES.some((h) => Math.hypot(h[0] - x, h[1] - z) < h[3] * 0.75 + 0.8) || n01(x / 6, z / 6, 96) < 0.42) continue; shrub("town", x, z, 1.3 + 1.9 * R() ** 2, Math.floor(R() * 3)); i++; }
      for (let i = 0; i < 16; i++) { const a = R() * TAU, r = (0.7 + 0.22 * R()) * edgeOf(by("mills"), a); if (TREAD.some((p) => Math.hypot(p[0] - by("mills").at[0] - r * Math.cos(a), p[2] - by("mills").at[2] - r * Math.sin(a)) < 3)) continue; shrub("mills", r * Math.cos(a), r * Math.sin(a), 1.6 + 1.6 * R(), i % 3); } }
    // an old pine at our own edge, that leans out over the drop
    for (const m of dressed([MODELS["painted-pine"](5, { h: 11.5, detail: 2 })].flat().map((q) => dyed(q, DYE.pine)), { seed: 9, dist: 14, full: 1.6 })) s.add(m, { at: [-13.6, y(-13.6, -4.4) - 0.3, -4.4], lean: [-9, -13], tree: { moss: 0.9 }, tag: "pine" });
    const R = rng(5); for (let i = 0; i < 20; i++) { const x = lerp(-13, 3.5, (i + R()) / 20), z = rim(x) + 0.2 - 0.5 * R(), k = 0.22 + 0.28 * R(); for (const q of [MODELS["painted-outcrop-limestone"](i + 3, { detail: 2 })].flat()) s.add({ ...q, colors: Float32Array.from(q.colors, (v, j) => Math.min(1, v * [1.5, 1.32, 1.36][j % 3])) }, { at: [x, y(x, z + 0.6) - 0.95 * k, z], scale: k, turn: 360 * R(), lean: [14 * (R() - 0.5), 14 * (R() - 0.5)], tint: ["#c8b8b0", "#b4a6a2", "#d2c4b6"][i % 3], tag: "rocks" }); }
  },
  flows,
  moving(s, t) {
    // three go over the bridge, one behind the other, a hand on the rope
    const { a: A, b: B } = BRIDGES.edge, L = Math.hypot(B[0] - A[0], B[2] - A[2]); [[0.3, 0], [0.365, 1], [0.47, 2]].forEach(([u0, i]) => { const u = u0 + (0.95 * t) / L, p = deckAt(BRIDGES.edge, u); s.model("walker", 21 + i, { detail: 2, gait: "walk", phase: (((u * L) / 1.02) % 1 + 1) % 1, cloak: 1, pack: 1, lantern: 0, scarf: 1, coat: ["#a8432e", "#4c6f3a", "#c9962c"][i], head: "hood", staff: i === 2 ? 1 : 0, look: 0.1 }, { x: p[0], y: p[1] + 0.05, z: p[2], turn: (Math.atan2(-(B[2] - A[2]), B[0] - A[0]) * 180) / Math.PI, tag: "bridge folk" }); });
    const p = flight(BIG).place(t - 0.3); WHO.forEach((w, i) => { const up = Math.atan2(p[1] - 1.7, Math.hypot(p[0] - w.x, p[2] - w.z)); s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, look: clamp(up * 1.2, -0.3, 0.9), ...w.p }, { x: w.x, z: w.z, turn: turned(i, t), tag: "party" }); }); },
  film: { secs: SECS, camera, wind: (t) => 0.42 + 0.6 * PRESS(t), blow: [-0.75, 0.35] },
};
export default scene;
