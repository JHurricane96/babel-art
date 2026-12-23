// Loose hills over a sea of cloud, at sunrise. Pieces of the land hang in the air with their woods still on them, and their streams run over the edge and blow away. Out of the cloud below comes a great ray, cloud running off its wings; it swims up past the four, who stand
// at the edge of one of the hills, so near that the grass lies down under it, and goes on between the hills into the light, and lesser ones after it. At the left the cloud pours over a pass in the mountains. We look north (-z) and a little down.
import type { Cast, Stage, V3 } from "../stage";
import { cloths, grasses, type Live, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { falling, type Shed } from "../leaves";
import { fall, mist } from "../river";
import { cloudSea } from "../cloudsea";
import { flight, ray } from "../ray";
import { dressed } from "../trees";
import { through } from "../steps";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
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
// ---- The loose hills.
interface Isle { at: V3; r: number; deep: number; seed: number; tall?: number }
const ISLES: Isle[] = [
  { at: [38, -5, -128], r: 31, deep: 58, seed: 1, tall: 1 }, { at: [-34, 27, -186], r: 17, deep: 40, seed: 2, tall: 0.8 }, { at: [98, 34, -262], r: 25, deep: 52, seed: 3, tall: 0.9 }, { at: [-78, -20, -300], r: 27, deep: 46, seed: 4, tall: 0.9 }, { at: [16, 58, -330], r: 19, deep: 44, seed: 5, tall: 0.8 },
  { at: [3, 19, -112], r: 5.2, deep: 12, seed: 6, tall: 0.45 }, { at: [71, 8, -96], r: 4.0, deep: 10, seed: 7, tall: 0.4 }, { at: [6, -18, -150], r: 3.4, deep: 8, seed: 8 }, { at: [-14, 40, -160], r: 2.6, deep: 7, seed: 9 }, { at: [62, 27, -180], r: 3.8, deep: 9, seed: 10 }, { at: [-52, 2, -150], r: 2.8, deep: 7, seed: 11 },
];
const BED = ["#8d7f78", "#a5968a", "#74696a", "#b3a294", "#857a76", "#988a80"].map(hex), rockAt = (x: number, h: number, z: number, k: number): V3 => { const v = h / k + 1.6 * n01(x / (6 * k), z / (6 * k) + h / 30, 31) + 0.35 * n01(x / k, z / k, 33), i = Math.floor(v); return tone(mix(BED[((i % 6) + 6) % 6], BED[(((i + 1) % 6) + 6) % 6], smooth(0.8, 1, v - i)), 0.8 + 0.4 * n01(x / 1.4 + h * 0.5, z / 1.4, 32)); };
const GRASS = hex("#708a4c"), DRY = hex("#a09a62");
/** How far its edge is from its middle at an angle, and how high its top is at a place. */
const edgeOf = (o: Isle, a: number) => o.r * (0.78 + 0.42 * n01(Math.cos(a) * 1.3 + o.seed * 9, Math.sin(a) * 1.3 + 4, 41) + 0.16 * (n01(Math.cos(a) * 4 + o.seed * 5, Math.sin(a) * 4, 42) - 0.5)), topOf = (o: Isle, x: number, z: number) => { const d = Math.hypot(x, z) / (edgeOf(o, Math.atan2(z, x)) + 1e-3); return o.at[1] + o.r * (0.2 * (1 - d * d) * (0.5 + 1.1 * n01((x + o.seed * 50) / (o.r * 0.7), z / (o.r * 0.7), 43)) + 0.03 * (n01(x / 2.2, z / 2.2, 44) - 0.5)); };
function isle(o: Isle): MeshData {
  const m = new Mesh("solid", true), far = Math.hypot(o.at[0], o.at[2]) > 200, N = o.r > 10 ? (far ? 84 : 132) : 56, K = o.r > 10 ? 26 : 12, D = o.r > 10 ? (far ? 46 : 84) : 34, bed = o.r > 10 ? 3.2 : 1.5,
    // the top, out to the edge; then down the broken side, in to a point that hangs
    pt = (i: number, j: number): V3 => {
      const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a), e = edgeOf(o, a);
      if (j <= K) { const r = (j / K) ** 0.85 * e, x = c * r, z = s * r; return [o.at[0] + x, topOf(o, x, z), o.at[2] + z]; }
      const v = (j - K) / D, h = v ** 1.12 * o.deep * (0.86 + 0.3 * n01(c * 1.4 + o.seed * 3, s * 1.4, 45)), b = h / bed + 1.1 * n01(c * 1.6 + o.seed, s * 1.6, 46), B = Math.floor(b), step = lerp(n01(B * 7.3, o.seed * 13, 47), n01((B + 1) * 7.3, o.seed * 13, 47), smooth(0.72, 1, b - B)) - 0.5, but = Math.abs(n01(c * 2.4 + o.seed * 3, s * 2.4 + h / (o.deep * 1.2), 48) - 0.5) * 2, chunk = n01(c * 6 + o.seed, s * 6 + h / (bed * 1.6), 49) - 0.5,
        r = e * Math.max(0, (1.03 - 0.03 * v) * (1 - v ** 1.55) ** 0.86 * (1 - 0.3 * (1 - but) ** 2 * smooth(0, 0.2, v)) + (0.17 * step + 0.13 * chunk) * smooth(0, 0.06, v) * smooth(1, 0.8, v)), q = topOf(o, c * e, s * e);
      return [o.at[0] + c * r + 0.12 * o.r * v * v * Math.sin(o.seed), q - h, o.at[2] + s * r + 0.1 * o.r * v * v * Math.cos(o.seed * 2)];
    }, ids: number[][] = [];
  for (let j = 0; j <= K + D; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => {
    const p = pt(i % N, j), J = Math.max(1, Math.min(K + D - 1, j)), U = sub(pt(i % N, J + 1), pt(i % N, J - 1)), W = sub(pt(i + 1, Math.max(1, j)), pt(i - 1, Math.max(1, j))); let n = norm([U[1] * W[2] - U[2] * W[1], U[2] * W[0] - U[0] * W[2], U[0] * W[1] - U[1] * W[0]] as V3); const out: V3 = j <= K ? [0, 1, 0] : [p[0] - o.at[0], j - K < 3 ? 2 : -o.r * 0.15, p[2] - o.at[2]]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v) as V3;
    const turf = tone(mix(GRASS, DRY, n01(p[0] / 5, p[2] / 5, 21)), 0.85 + 0.3 * n01(p[0] / 1.5, p[2] / 1.5, 22)), c = j <= K ? mix(turf, rockAt(...p, bed), 0.75 * smooth(0.82, 0.62, n[1])) : mix(rockAt(...p, bed), mix(turf, hex("#4f6236"), 0.5), 0.9 * smooth(3.4, 0.4, topOf(o, p[0] - o.at[0], p[2] - o.at[2]) - p[1] + 2.4 * (n01((i / N) * 30, o.seed, 23) - 0.4)) * (o.r > 10 ? 1 : 0.8));
    return m.v(p, c, n);
  }));
  for (let j = 0; j < K + D; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  return m.done();
}

// ---- The great ray's way: up out of the cloud at the right, by us, between the hills and away.
const WAY = along([{ p: [170, -110, -190], w: 1 }, { p: [114, -84, -150], w: 1 }, { p: [72, -54, -112], w: 1 }, { p: [38, -24, -76], w: 1 }, { p: [10, -4, -50], w: 1 }, { p: [-20, 11, -46], w: 1 }, { p: [-49, 23, -72], w: 1 }, { p: [-58, 31, -120], w: 1 }, { p: [-44, 37, -178], w: 1 }, { p: [2, 48, -232], w: 1 }, { p: [70, 60, -290], w: 1 }, { p: [160, 80, -370], w: 1 }]),
  S0 = through([[-4, 22, 13], [0, 74, 13], [3, 112, 13.2], [9, 192, 13.6], [14, 262, 14.4], [21, 366, 15]]), BIG = { way: WAY, s: S0, size: 21, beat: 0.26, wide: 40, at: 0.1, rest: (t: number) => smooth(8.6, 10, t) * smooth(13.4, 11.8, t) }, OUT = (() => { const f = flight(BIG); let t = -3; while (t < 12 && f.place(t)[1] < CLOUD + 7) t += 0.05; return t; })(), UPAT = flight(BIG).place(OUT),
  LESS = ([[-30, 7.6, 11, 5, 0.52, 0.3], [-44, 6.4, -14, 1, 0.58, 0.8], [-58, 8.2, 3, -9, 0.49, 0.1], [-72, 5.8, 17, 8, 0.62, 0.55], [-86, 6.9, -9, -3, 0.55, 0.95]] as const).map(([lag, size, side, high, beat, at]) => ({ way: WAY, s: (t: number) => S0(t) + lag + 3 * Math.sin(t * 0.5 + at * 9), size, beat, wide: 40, at, off: [side, high] as [number, number], rest: (t: number) => smooth(0.35, 0.8, Math.sin(t * 0.62 + at * 20)) })), LEAVES_CLOUD = LESS.map((q) => { const f = flight(q); let t = -4; while (t < 16 && f.place(t)[1] < CLOUD + 5) t += 0.05; return { t, p: f.place(t), size: q.size }; });
/** How hard its wings press the air down on us (0 to 1). */
const PRESS = (t: number) => { const p = flight(BIG).place(t); return Math.exp(-((Math.hypot(p[0] + 6, p[2] + 8) / 46) ** 2)); };

const YAW = through([[0, 10, 0], [3.4, 13], [7.4, 2], [10, -11], [13.6, -12], [20, 4, 0]]), UP = through([[0, -8.5, 0], [3.6, -11.5, 0], [8, -6.8], [11.5, 0.5], [20, 3.4, 0]]), EYE0: V3 = [2.2, 5.2, 1.8];
const camera = (t: number) => { const e = smooth(0, SECS, t), a = YAW(t) * rad, b = UP(t) * rad, at: V3 = [EYE0[0] - 0.9 * e, EYE0[1] + 0.2 * e, EYE0[2] - 1.2 * e]; return { at, look: [at[0] + 20 * Math.sin(a) * Math.cos(b), at[1] + 20 * Math.sin(b), at[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 }; };
const WHO = [{ x: -7.0, z: -8.6, coat: "#7a2c20", cloak: "#c63a22", turn: 40, p: { head: "hood", staff: 1 } }, { x: -5.8, z: -7.6, coat: "#6a5228", cloak: "#dca02c", turn: 46, p: { head: "hood", staff: 0 } }, { x: -8.4, z: -8.2, coat: "#2c4460", cloak: "#2f6c9c", turn: 34, p: { head: "bare", staff: 0 } }, { x: -9.4, z: -6.9, coat: "#38502c", cloak: "#4c7c40", turn: 44, p: { head: "hood", staff: 1 } }] as { x: number; z: number; coat: string; cloak: string; turn: number; p: Record<string, string | number> }[];
/** They turn after it, each in its own time. */
const TURNED = WHO.map((w, i) => { const f = flight(BIG), l: number[] = []; let a = w.turn; for (let k = 0; k <= SECS * 30 + 2; k++) { const p = f.place(k / 30 - 0.3 - 0.15 * i); let d = Math.atan2(p[0] - w.x, -(p[2] - w.z)) / rad - a; d = ((d + 540) % 360) - 180; a += clamp(d, -40, 40) * 0.045; l.push(a); } return l; }), turned = (i: number, t: number) => { const u = clamp(t * 30, 0, SECS * 30), k = Math.floor(u); return lerp(TURNED[i][k], TURNED[i][k + 1], u - k); };

// ---- Trees on the hills: old, few, wind-bent; blossom on some.
const DYE: Record<string, string[]> = { pine: ["#23402f", "#3d6242", "#688a52", "#a3b36a"], maple: ["#8a3f52", "#bc6474", "#e09a9c", "#f6cfc4"], birch: ["#5d6f32", "#8d9c42", "#bfc45c", "#e4e09a"], cypress: ["#1f3a30", "#34584a", "#5a7c5c", "#90a474"] }, lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2],
  dyed = (d: MeshData, cs: string[]): MeshData => { if (d.kind !== "foliage") return d; const o = Float32Array.from(d.colors), c = cs.map(hex); for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); } return { ...d, colors: o }; };
const TREES = (() => { const R = rng(17), l: { x: number; y: number; z: number; kind: string; h: number; seed: number }[] = []; for (const o of ISLES) { const n = o.r > 24 ? 15 : o.r > 10 ? 8 : o.r > 3.6 ? 2 : 1; for (let i = 0, k = 0; k < 400 && i < n; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.74 * edgeOf(o, a), x = r * Math.cos(a), z = r * Math.sin(a); if (l.some((t) => Math.hypot(t.x - o.at[0] - x, t.z - o.at[2] - z) < (o.r > 10 ? 6.5 : 2))) continue; const kind = o.r < 6 ? "pine" : R() < 0.46 ? "pine" : R() < 0.45 ? "maple" : R() < 0.6 ? "birch" : "cypress"; l.push({ x: o.at[0] + x, y: topOf(o, x, z), z: o.at[2] + z, kind, h: (o.r > 10 ? 11 + 9 * R() : 5 + 2.4 * R()), seed: i + o.seed * 7 }); i++; } } return l; })();
/** Where the streams go over. */
const FALLS = ([[0, 2.55, 3.6], [0, 1.15, 2.2], [1, 1.75, 1.8], [2, 1.9, 2.4], [3, 0.9, 2.2]] as const).map(([k, a, wide]) => { const o = ISLES[k], e = edgeOf(o, a), c = Math.cos(a), s = Math.sin(a), top: V3 = [o.at[0] + c * e * 1.0, topOf(o, c * e, s * e) + 0.25, o.at[2] + s * e * 1.0]; return { top, foot: [top[0] + c * 9 - 5, CLOUD - 4, top[2] + s * 9 + 3] as V3, wide, along: [-s, c] as [number, number], k }; });

function flows(s: Cast): Live[] {
  const R = rng(6), tufts: Tuft[] = [], bloom: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 9000; i++) {
    const x = lerp(-24, 12, R()), z = lerp(-13, 8, R()), h = s.ground(x, z); if (h < -1.4 || Math.hypot(x - EYE0[0], z - EYE0[2]) < 4.2 || WHO.some((w) => Math.hypot(w.x - x, w.z - z) < 0.55)) continue;
    const c = tone(mix(GRASS, DRY, R()), 0.85 + 0.5 * R());
    if (n01(x / 2.6, z / 2.6, 51) > 0.63 && R() < 0.5) bloom.push({ p: [x, h, z], slope: [0, 0], h: 0.2 + 0.12 * R(), c: tone(mix(hex("#efe6d4"), hex("#d9c0dc"), R()), 0.95 + 0.2 * R()).map((v) => v ** 2.2) as V3, plume: 0 }); else tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.32 * (0.55 + 0.95 * n01(x / 4, z / 4, 16)), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
  }
  const hung: Shed[] = []; for (const t of TREES) if (t.kind === "maple" && Math.hypot(t.x, t.z) < 215) for (let i = 0; i < 26; i++) { const a = R() * TAU, r = t.h * 0.32 * Math.sqrt(R()); hung.push({ at: [t.x + r * Math.cos(a), t.y + t.h * lerp(0.45, 0.8, R()), t.z + r * Math.sin(a)], c: hex(["#f2c8c4", "#e3a3a6", "#fbe6dc"][i % 3]) }); }
  const big = flight(BIG), wings: Parameters<typeof mist>[0]["from"] = [];
  // cloud that runs off its wings as it comes up
  for (let i = 0; i < 90; i++) { const t = OUT - 0.5 + 3.4 * R() ** 1.3, j = big.at(t), k = 4 + Math.floor(R() * 18), p = j[k].p; if (p[1] < CLOUD - 8) continue; wings.push({ at: [p[0], p[1] - 1.5, p[2]], t, size: 5.5, rise: -7, go: [-6, 6], strength: 0.3 }); }
  for (const q of LEAVES_CLOUD) for (let i = 0; i < 6; i++) wings.push({ at: [q.p[0] + 5 * (R() - 0.5), q.p[1] - 1, q.p[2] + 5 * (R() - 0.5)], t: q.t + 0.2 * i, size: 4.4, rise: -4, strength: 0.26 });
  return [
    cloudSea({ level: CLOUD, high: 27, size: 78, drift: [-5.5, 2.4], from: EYE0, facing: 2, half: 66, reach: [40, 7000], sun: SUN, area: [-560, -900, -40, -330],
      runs: (x, z) => { const g = far(x, z), dx = x - PASS[0], dz = z - PASS[2], down: V3 = norm([0.44, 0, 0.9]), l = dx * down[0] + dz * down[2], a = Math.abs(dx * down[2] - dz * down[0]), w = smooth(120, 60, a), k = w * smooth(-230, -150, l) * smooth(270, 170, l); if (k < 0.01) return [0, 0, 0]; const over = l < 0 ? PASS[1] + 9 - 0.02 * l : lerp(PASS[1] + 9, CLOUD, smooth(0, 200, l) ** 0.8), y0 = Math.max(over, Math.min(g + 8, over + 14)); return [(y0 - CLOUD) * k, 15 * down[0] * k * smooth(-140, 10, l), 15 * down[2] * k * smooth(-140, 10, l)]; },
      stirred: [{ at: [UPAT[0], UPAT[2]], t: OUT, wide: 26 }, ...LEAVES_CLOUD.filter((q) => q.t > -2 && q.t < 15).slice(0, 5).map((q) => ({ at: [q.p[0], q.p[2]] as [number, number], t: q.t, wide: 9 }))],
      colours: { light: "#ffe2c4", warm: "#ee9a92", shade: "#7d86bc", deep: "#3f4e8c" }, power: 1.0 }),
    ray(BIG), ...LESS.map((q, i) => ray({ ...q, back: ["#33456b", "#3d3f66", "#2f4a66", "#3a3a5e", "#344a70"][i] })),
    grasses(tufts, { blades: 9, seg: 3, wide: 0.27, seed: 1, thick: 0.013, shadow: false }), grasses(bloom, { blades: 6, seg: 3, wide: 0.18, seed: 2, thick: 0.03, shadow: false }),
    cloths(WHO.flatMap((w, i) => { const b = y(w.x, w.z); return [{ at: [w.x, b + 1.44, w.z] as V3, turn: w.turn, colour: w.cloak, long: 1.4, top: 0.46, hem: 1.2, seed: 0.2 + 0.23 * i }]; })),
    ...FALLS.map((f, i) => fall({ top: f.top, foot: f.foot, wide: f.wide, along: f.along, strands: Math.round(f.wide * 5), colour: "#9a94b6", deep: "#666da0", seed: 3 + i, out: 6, even: true })),
    mist({ from: [...wings, ...FALLS.flatMap((f) => [0.45, 0.62, 0.8, 0.95].map((u) => ({ at: [lerp(f.top[0], f.foot[0], Math.sqrt(u)), lerp(f.top[1], f.foot[1], u), lerp(f.top[2], f.foot[2], Math.sqrt(u))] as V3, every: 0.45, size: 4.5 + 9 * u, rise: -5, go: [-3, 1] as [number, number], strength: 0.17 }))), ...ISLES.filter((o) => o.at[1] - o.deep < CLOUD + 12).map((o) => ({ at: [o.at[0], CLOUD + 5, o.at[2] + o.r * 0.4] as V3, every: 0.6, size: 13, rise: 3, strength: 0.14 }))], dark: "#a3a8d2", bright: "#ffe6d2", light: () => 0.75, life: 4.4, most: 700 }),
    flock({ way: along([{ p: [70, -12, -100], w: 3 }, { p: [48, 14, -92], w: 3 }, { p: [18, 24, -104], w: 3.4 }, { p: [4, 30, -134], w: 3.6 }, { p: [30, 38, -165], w: 4 }, { p: [80, 44, -180], w: 5 }, { p: [150, 60, -200], w: 6 }]), n: 70, span: 26, head: 6, speed: 9.5, size: 1.1, back: "#f6eee6", belly: "#e6dcdc", floor: -90 }),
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
    for (const o of ISLES) s.add(isle(o), { tag: "isles" });
    for (const t of TREES) { const d = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: d < 190 ? 1 : 0 })].flat().map((m) => dyed(m, DYE[t.kind])); for (const m of d < 175 ? dressed(parts, { seed: t.seed + 1, dist: d, full: 1.2 }) : parts) s.add(m, { at: [t.x, t.y - 0.2, t.z], lean: [0, -5 + 10 * n01(t.x, t.z, 9)], tree: { moss: 0.5 }, tag: "trees" }); }
    // an old pine at our own edge, that leans out over the drop
    for (const m of dressed([MODELS["painted-pine"](5, { h: 11.5, detail: 2 })].flat().map((q) => dyed(q, DYE.pine)), { seed: 9, dist: 14, full: 1.6 })) s.add(m, { at: [-13.6, y(-13.6, -4.4) - 0.3, -4.4], lean: [-9, -13], tree: { moss: 0.9 }, tag: "pine" });
    const R = rng(5); for (let i = 0; i < 20; i++) { const x = lerp(-13, 3.5, (i + R()) / 20), z = rim(x) + 0.2 - 0.5 * R(), k = 0.22 + 0.28 * R(); for (const q of [MODELS["painted-outcrop-limestone"](i + 3, { detail: 2 })].flat()) s.add({ ...q, colors: Float32Array.from(q.colors, (v, j) => Math.min(1, v * [1.5, 1.32, 1.36][j % 3])) }, { at: [x, y(x, z + 0.6) - 0.95 * k, z], scale: k, turn: 360 * R(), lean: [14 * (R() - 0.5), 14 * (R() - 0.5)], tint: ["#c8b8b0", "#b4a6a2", "#d2c4b6"][i % 3], tag: "rocks" }); }
  },
  flows,
  moving(s, t) { const p = flight(BIG).place(t - 0.3); WHO.forEach((w, i) => { const up = Math.atan2(p[1] - 1.7, Math.hypot(p[0] - w.x, p[2] - w.z)); s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, look: clamp(up * 1.2, -0.3, 0.9), ...w.p }, { x: w.x, z: w.z, turn: turned(i, t), tag: "party" }); }); },
  film: { secs: SECS, camera, wind: (t) => 0.42 + 0.6 * PRESS(t), blow: [-0.75, 0.35] },
};
export default scene;
