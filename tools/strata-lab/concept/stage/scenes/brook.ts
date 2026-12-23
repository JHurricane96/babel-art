// A brook in a summer wood on an ordinary morning, and all that lives by it. The water comes down a mossy step into a pool; bluebells
// stand in drifts under young beeches; trout lie in the clear of the pool, and one leaps the step. Rabbits feed on the bank, a hind and her fawn graze farther up, a squirrel
// goes over the brook by a fallen tree and up a trunk. Then a fox comes along the other bank, and everything that can run runs. Alone, it
// stalks the trout by the gravel, leaps on them, and has nothing but a wet paw. Nothing here is rare.
// The camera stands in the shallows below the pool and looks up the brook (-z).
import type { Cast, Stage, V3 } from "../stage";
import { beast, beasts, type Now } from "../beasts";
import { grasses, type Tuft } from "../flow";
import { along, flock } from "../flock";
import { falling, type Shed } from "../leaves";
import { dressed } from "../trees";
import { fall, mist, spray, wakes, type Hit } from "../river";
import { FOX, HIND, RABBIT, SQUIRREL, SIZES } from "../wild";
import { leapt, shoal, trout, type Wish } from "../trout";
import { LONGFEET, PAWS, leaper, through, way, type Bearing, type Knot } from "../steps";
import { Hops, climb, joined, type Hopper } from "../hops";
import { paced } from "../lizard";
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
  // (a shelf of gravel by the left bank, where a fox can stand)
  const shelf = 0.62 * Math.exp(-((x + 4.0) ** 2 + (z + 6.35) ** 2) / 1.5), bed = Math.min(-0.13 + base, base + shelf - lerp(0.42, 1.0, smooth(-3.4, -8, z) * (1 - above(z))) * smooth(0.3, -1.4, d) + 0.12 * b * (1 - 0.7 * Math.min(1, shelf * 1.6)));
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
  for (let i = 0; i < 6000 && TREES.length < 58; i++) { const z = -27 - 95 * R(), x = (R() - 0.5) * 1.9 * (14 - z); if (Math.abs(x - mid(z)) < 5.5 || (z > -50 && Math.abs(x - 19.4 - (-28 - z) * 0.28) < 3.2) || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 8.5 + 6 * n01(x / 20, z / 20, 3))) continue; const k = n01(x / 26, z / 26, 4); TREES.push({ kind: k < 0.6 ? "beech" : k < 0.75 ? "birch" : "oak", x, z, h: 19 + 8 * R(), seed: i }); }
}
const inWay = (x: number, z: number) => TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 1.1);

// ---- When: quiet, the squirrel, the fox, the flight, the fox alone. (Seconds. Nothing is slowed down here: what is drawn larger than life falls faster instead, or it would seem to float.)
const SECS = 20, FISH_POSES = 720, HEAR = 8.6, SEE = 9.3, falls = (large: number) => 9.8 * large;
const inPicture = { quick: 32, slow: 6 };

// ---- Rabbits. Each has its own morning, and its own way out: some up the slope and behind the beech, some past us.
const RAB: Hopper = { build: RABBIT, size: SIZES.rabbit, legs: LONGFEET, g: falls(1.45), rest: { hind: 0.02, fore: 0.4, y: 0.42, mood: { pitch: -5, arch: 17, neck: -20, head: 8, tail: 20, ears: 0.75, curl: 0 } }, up: { back: 0.16, y: 0.6, mood: { pitch: 52, arch: 14, neck: -18, head: -30, ears: 1 }, paws: [0.07, 0.62] }, run: { land: 0.6, past: 0.42, reach: 0.88, down: 0.56, off: 0.58 } }, YOUNG: Hopper = { ...RAB, size: SIZES.rabbit * 0.66 };
const hopper = (o: Hopper, pts: [number, number][]) => new Hops(o, way(pts, 1, 0.22), y, 0, 0), till = (h: Hops, t: number, seed: number) => h.feed(Math.max(0.05, t - h.t), seed);
const RABBITS = [
  // the nearest: feeds, moves on, feeds
  (() => { const h = hopper(RAB, [[4.8, -4.5], [4.15, -4.55], [3.7, -4.7], [3.42, -5.1], [3.65, -5.65], [4.5, -6.0], [5.6, -5.7], [6.9, -6.2], [8.4, -6.0], [10, -6.4], [13, -6.4]]); h.feed(1.5, 1).shuffle(0.2).feed(1.9, 2).shuffle(0.24, 0.56); return till(h, HEAR - 0.02, 3).sit(0.26).wait(0.62, [[0.25, { head: -24 }], [0.5, { head: -31 }]]).run([[4.4, 0.17], [5.8, 0.17], [6.6, 0.17], [7, 0.18], [7, 0.18], [7, 0.18]]); })(),
  // one that sits up early on and looks round
  (() => { const h = hopper(RAB, [[4.7, -6.15], [5.3, -6.3], [5.8, -6.6], [6.05, -7.3], [6.8, -8.3], [6.9, -9.8], [8.0, -11.2], [8.9, -13.0], [9.2, -14.9], [8.6, -16.9], [7.5, -18.8], [6.6, -21]]); h.feed(1.9, 4).sit(0.36).wait(1.7, [[0.5, { neck: -8, head: -36 }], [1.3, { neck: -20, head: -26 }]]).down().feed(1.1, 5).shuffle(0.22); return till(h, HEAR + 0.12, 6).sit(0.26).wait(0.3).run([[4.6, 0.17], [6, 0.16], [6.6, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17]]); })(),
  (() => { const h = hopper(RAB, [[5.2, -8.0], [4.6, -8.1], [4.2, -8.3], [4.15, -8.85], [4.9, -9.35], [6.0, -9.6], [6.9, -10.9], [8.3, -12.0], [9.1, -13.9], [9.0, -15.8], [8.1, -17.6], [7.0, -19.6], [6.4, -22]]); h.feed(0.7, 7).shuffle(0.2).feed(2.6, 8).shuffle(0.18).feed(1.5, 9).shuffle(0.18); return till(h, HEAR - 0.1, 10).sit(0.28).wait(0.72).run([[4.4, 0.17], [5.9, 0.16], [6.6, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17]]); })(),
  // a young one, that cannot keep still, and is the last to see it
  (() => { const h = hopper(YOUNG, [[5.9, -8.7], [6.4, -8.5], [6.9, -8.25], [7.5, -8.35], [8.2, -7.9], [9.3, -7.9], [10.6, -7.4], [13, -7.6]]); h.feed(0.5, 11).shuffle(0.2, 0.42).shuffle(0.18, 0.4).feed(1.3, 12).sit(0.24).wait(0.5).down(0.24).shuffle(0.16, 0.4).feed(1.6, 13).shuffle(0.18, 0.4); return till(h, HEAR + 0.4, 14).sit(0.22).wait(0.3).run([[3.8, 0.15], [5, 0.14], [5.6, 0.15], [5.8, 0.15], [5.8, 0.15], [5.8, 0.15]]); })(),
  (() => { const h = hopper(RAB, [[2.9, -9.7], [3.5, -9.8], [4.0, -9.9], [4.7, -10.3], [5.6, -10.4], [6.6, -11.6], [8.0, -12.5], [8.9, -14.3], [8.7, -16.4], [7.6, -18.5], [6.6, -20.6], [6, -23]]); h.feed(2.8, 15).shuffle(0.24).feed(2.4, 16); return till(h, HEAR + 0.05, 17).sit(0.3).wait(0.66).run([[4.4, 0.17], [5.8, 0.17], [6.6, 0.16], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17], [6.8, 0.17]]); })(),
].map((h, i) => { const a = h.act(), to = h.gone; return { ...a, size: i === 3 ? YOUNG.size : RAB.size, to, pace: paced(0, to, joined(a.busy.filter(([p]) => p < to).map(([p, q]): [number, number] => [p, Math.min(q, to)])), inPicture.quick, inPicture.slow) }; });

// ---- The squirrel: along the fallen tree in runs and stops, a leap to the beech, a look, and up round it when the alarm goes.
const SQ: Hopper = { build: SQUIRREL, size: SIZES.squirrel, legs: LONGFEET, g: falls(2.3), wide: 0.55, rest: { hind: 0.02, fore: 0.38, y: 0.36, mood: { pitch: -4, arch: 16, neck: -12, head: 6, tail: 20, ears: 0.7, curl: 0.85 } }, up: { back: 0.14, y: 0.5, mood: { pitch: 54, arch: 14, neck: -18, head: -32, curl: 1 }, paws: [0.08, 0.52] }, run: { land: 0.55, past: 0.32, reach: 0.72, down: 0.46, off: 0.48 } };
const LOG_WAY = way([[LOG[0][0], LOG[0][2]], [lerp(LOG[0][0], LOG[1][0], 0.1), lerp(LOG[0][2], LOG[1][2], 0.1)], [LOG[1][0], LOG[1][2]]], 1, 0.1), bark = (x: number, z: number) => { const u = (x - LOG[0][0]) / (LOG[1][0] - LOG[0][0]), p = onLog(u), r = lerp(0.36, 0.27, u); return p[1] - r + Math.sqrt(Math.max(0, r * r - (z - p[2]) ** 2)); };
const RUNS = (() => { const h = new Hops(SQ, LOG_WAY, bark, 0.2, 0); return h.wait(0.5, [[0.2, { curl: 1 }]]).run([[2.6, 0.13], [3.4, 0.13], [3.4, 0.13], [2.6, 0.12]], true).sit(0.22).wait(1.35, [[0.3, { head: -40 }], [0.9, { head: -28, curl: 0.8 }], [1.2, { curl: 1 }]]).down(0.22).run([[2.8, 0.13], [3.4, 0.13], [2.6, 0.12]], true).wait(0.7, [[0.2, { curl: 1, neck: 4 }], [0.5, { curl: 0.7, neck: -12 }]]).run([[2.8, 0.13], [3.4, 0.13], [3.2, 0.13], [2.4, 0.12]], true).wait(0.85, [[0.25, { neck: 14, head: 10 }], [0.6, { neck: 2, curl: 1 }]]); })();
const LEAVES = (() => { const [x, z] = LOG_WAY.at(RUNS.s), go = LOG_WAY.go(RUNS.s), at = (s: number, side: number): V3 => { const a = x + go[0] * s - go[1] * side, b = z + go[1] * s + go[0] * side; return [a, bark(a, b), b]; }; return { p: at(0, 0), go, side: (i: number) => at(SQ.size * ((i < 2 ? SQ.rest.hind : SQ.rest.fore) + [0, 0.03, 0.03, -0.02][i]), (i % 2 ? -1 : 1) * SQ.size * SQ.wide! * (i < 2 ? SQUIRREL.hind.z : SQUIRREL.fore.z)) }; })();
const CLIMB = climb(SQ, { from: LEAVES.p, go: LEAVES.go, side: LEAVES.side, t: RUNS.t, axis: [BEECH[0], BEECH[2]], radius: (h) => TRUNK * (1 - 0.018 * (h - 3)), angle: Math.PI - 0.12, y: LEAVES.p[1] + 1.05, fly: 0.26, round: -0.95, most: 1.3, then: [[0, 0.25], [2.6, 1.1], [0, 0.6], [6.4, 2.4]] });
const SQUIRREL_ACTS = [{ a: RUNS.act(), from: 0.2, to: RUNS.t }, { a: CLIMB, from: CLIMB.from, to: CLIMB.to }], SQ_PACE = [paced(0.2, RUNS.t, joined(SQUIRREL_ACTS[0].a === CLIMB ? [] : (SQUIRREL_ACTS[0].a as ReturnType<Hops["act"]>).busy.map(([p, q]): [number, number] => [Math.max(0.21, p), Math.min(q, RUNS.t - 0.001)])), 38, 6), paced(CLIMB.from, CLIMB.to, [[CLIMB.from + 0.001, CLIMB.to - 0.01]], 38, 6)];
const squirrelAt = (_i: number, t: number): Now => { const n = t < RUNS.t ? 0 : 1, q = SQUIRREL_ACTS[n]; return { ...q.a.root(clamp(t, q.from, q.to)), clip: n, u: SQ_PACE[n].u(t), gone: t > CLIMB.to - 0.25 }; };

// ---- The hind and her fawn, on the slope beside the beech, against the light: they graze; the hind looks up now and then; and off up the slope in high leaps.
const grazes = (T: number, up: [number, number][], seed: number) => {
  // (`up`: from when to when its head is up, in the film's time)
  const N: Knot[] = [], H: Knot[] = [], hear = HEAR + 0.25 + 0.2 * seed, put = (t: number, n: number, h: number, v?: number) => (N.push([t - T, n, v]), H.push([t - T, h, v]));
  put(-1, -97, 12, 0);
  let t = -0.2;
  for (const [a, b] of [...up, [hear, 99] as [number, number]]) { for (let k = 0; t < a - 0.55; k++, t += 0.7) { const u = Math.sin(k * 2.3 + seed * 4); put(t, -97 + 5 * u, 12 - 6 * u); } put(a - 0.2, -96, 12, 0); put(a + (b > 90 ? 0.28 : 0.6), 9, -4); if (b < 90) { put((a + b) / 2, 4, -8), put(b, 8, -3, 0); t = b + 0.9; } }
  N.push([-0.8, 11, 0], [-0.35, 0, 0]), H.push([-0.8, -5, 0], [-0.35, 0, 0]);
  const n = through(N.sort((a, b) => a[0] - b[0])), h = through(H.sort((a, b) => a[0] - b[0]));
  return (u: number): Partial<Bearing> => (u > -0.35 ? {} : { neck: n(u), head: h(u), pitch: (5 * Math.min(0, n(u))) / 97, tail: 12 * Math.max(0, Math.sin(u * 9 + seed)) * Math.max(0, Math.sin(u * 1.3 + seed * 2)) });
};
const DEER = [
  { size: SIZES.deer, T: SEE + 0.42, fly: 0.58, v: [4.6, 6.2, 7, 7.4, 7.6, 7.6], up: [[3.1, 4.6]] as [number, number][], pts: [[7.6, -15.2], [9.6, -15.4], [10.9, -16.0], [12.6, -17.4], [14.6, -20], [16.6, -23.5], [18.6, -28], [20.6, -34], [22, -42], [23, -52]] as [number, number][] },
  { size: SIZES.deer * 0.66, T: SEE + 0.72, fly: 0.54, v: [4.2, 5.6, 6.4, 6.8, 7, 7, 7], up: [[5.6, 6.7]] as [number, number][], pts: [[9.4, -14.5], [11.4, -14.7], [12.6, -15.3], [14.3, -17], [16.2, -19.6], [18.2, -23], [20.2, -28], [22.2, -34], [23.6, -42], [24.6, -52]] as [number, number][] },
].map((d, i) => {
  const k = d.size, perches: number[] = [];
  let from = -0.55 + 0.6 * k;
  for (const v of d.v) { perches.push(from + v * d.fly + 0.66 * k); from = perches[perches.length - 1] + 0.82 * k; }
  const a = leaper({ build: HIND, size: k, way: way(d.pts, 1, 0.5), ground: y, perches, fly: d.fly, slow: 7, before: 0, after: 3, stands: true, g: falls(1.15), tail: -60, mood: grazes(d.T, d.up, i) });
  return { ...d, a, end: a.O[a.O.length - 1] + 0.3, pace: paced(-d.T, a.O[a.O.length - 1] + 0.3, [[-1.5, a.O[a.O.length - 1] + 0.29]], 30, 6) };
});
const deerAt = (i: number) => (_n: number, t: number): Now => { const d = DEER[i], u = t - d.T; return { ...d.a.root(Math.min(u, d.end)), clip: 0, u: d.pace.u(u), gone: u > d.end }; };

// ---- The fox: along the left bank at a trot, slower, still, with one paw up; low, and a step, and a step; and a dart, low and quick, down with both paws on the fish. Which is not there.
const POUNCE = 15.7, FLY = 0.42, LANDS = 2.2, PAST = 0.5, FOX_WAY = way([[-15.5, -10.2], [-13, -9.8], [-10.4, -8.7], [-8.2, -7.6], [-6.9, -7.05], [-5.95, -6.74], [-4.1, -6.3], [-3, -6.15], [-1, -5.9]], 5, 0.6), FOX_GAIT = { stride: (v: number) => 0.46 + 0.34 * v, duty: 0.56, offs: [0, 0.5, 0.54, 0.04] as [number, number, number, number], lift: [0.08, 0.13] as [number, number], before: [-0.02, 0.04] as [number, number] };
// Its dart (the owner, 2026-12-23: the old leap was "a big action to cover a small distance", 1.3 m up for 2 m on): no higher than it must be, long and level; its fore paws strike, its back bends and its hind feet swing in past them, and what speed
// is left goes into a second jab, half a metre on, where it stops. Its nose stays on the fish all the while.
const LEAP = {
  gather: 0.34, deep: 0.2, sunk: 0.12, tilts: [13, -13] as [number, number], give: 0.34, alight: 0.07, past: PAST, swing: 0.3,
  air: {
    arch: [[0, -15], [0.35, -10], [0.7, 2], [1, 10]] as [number, number][], neck: [[0, -14], [0.4, -16], [0.75, -18], [1, -16]] as [number, number][], head: [[0, 2], [0.5, 6], [1, 8]] as [number, number][], tail: [[0, -8], [0.4, -2], [0.8, 8], [1, 12]] as [number, number][],
    fore: [[0.16, 0.1, -0.44], [0.42, 0.3, -0.36], [0.74, 0.46, -0.4]] as [number, number, number][], hind: [[0.1, -0.5, -0.56], [0.28, -0.62, -0.44], [0.5, -0.42, -0.36], [0.76, -0.02, -0.42]] as [number, number, number][],
    down: { pitch: [[0.1, -13], [0.24, -5], [0.44, 2], [0.8, 0]] as [number, number][], arch: [[0.12, 21], [0.24, 25], [0.46, 6], [0.72, 1], [1.1, 5]] as [number, number][], neck: [[0.12, -20], [0.32, -26], [0.52, -34], [1, -40]] as [number, number][], head: [[0.2, 8], [0.5, 14], [0.9, 20]] as [number, number][], tail: [[0.14, 22], [0.34, 26], [0.62, 4], [1.05, -26]] as [number, number][] },
  },
};
const FOX_MOOD = (() => {
  const L = FLY, neck = through([[-8, 2, 0], [-5.1, 4], [-4.5, 24], [-3.6, 26], [-3.0, -10], [-2.5, -30], [-1.3, -34, 0], [-0.7, -20], [-0.14, 0, 0], [L + 0.7, 0, 0], [L + 1.2, 6], [L + 1.7, 16], [L + 2.2, 14], [L + 2.9, 30, 0], [L + 5, 27, 0]]), head = through([[-8, 0, 0], [-5.1, 0], [-4.5, -8], [-3.6, -6], [-2.5, 12], [-1.3, 14, 0], [-0.2, 0, 0], [L + 0.7, 0, 0], [L + 1.3, 6], [L + 2.2, 10], [L + 2.9, -10, 0], [L + 5, -8, 0]]), tail = through([[-8, 0, 0], [-4.6, 4], [-4.2, -10], [-2.6, 6], [-1.4, 14], [-0.3, 0], [L + 0.2, 0], [L + 1.4, -8], [L + 3, -6, 0]]);
  return (t: number): Partial<Bearing> => ({ neck: neck(t), head: head(t), tail: tail(t) + 5 * Math.sin(t * 2.6), pitch: -3 * smooth(-3.2, -2.5, t) * smooth(-0.5, -1, t) });
})(), foxed = (phase0: number) => leaper({ build: FOX, size: SIZES.fox, way: FOX_WAY, ground: y, legs: PAWS, perches: [LANDS], fly: FLY, slow: 1, before: 0.1, after: 0, g: falls(1.4), tail: -20, gait: FOX_GAIT, phase0, lift: FOX_GAIT.lift, low: (t) => LEAP.sunk * smooth(-3.5, -2.6, t), mood: FOX_MOOD, ...LEAP,
  into: [[-7.8, -8.3, 2.35], [-4.95, -1.72, 2.2], [-4.3, -1.14, 0], [-2.95, -1.14, 0], [-2.45, -0.98, 0.5], [-1.35, -0.06, 0.2]], paws: [[{ on: 0.42, off: 1.6, s: PAST - 0.06, side: 0, via: [[0.4, 0.1, 0.24], [0.75, 0.34, 0.2]] }, { on: 2.55, off: 1e6, s: PAST - 0.2, side: 0, via: [[0.18, 0.1, 0.3], [0.34, 0.13, 0.22], [0.46, 0.1, 0.31], [0.58, 0.13, 0.22], [0.7, 0.1, 0.3], [0.84, 0.08, 0.2]] }], [{ on: 0.48, off: 1e6, s: PAST + 0.1, side: 0, via: [[0.4, 0.1, 0.27], [0.75, 0.34, 0.22]] }]] });
// (its stride is set so that it stops with a fore paw in the air)
const FOX_ACT = (() => { const f = foxed(0).phase(-3.6), a = foxed(FOX_GAIT.offs[2] + FOX_GAIT.duty + 0.2 - (f % 1)); return a; })(), FOX_FROM = -7.6, FOX_TO = SECS - POUNCE + 0.1, FOX_PACE = paced(FOX_FROM, FOX_TO, [[FOX_FROM + 0.01, -4.1], [-3, FLY + 3.2]], 28, 8);
const foxAt = (_i: number, t: number): Now => { const u = t - POUNCE; return { ...FOX_ACT.root(u), clip: 0, u: FOX_PACE.u(u), gone: u < FOX_FROM }; };

// ---- The fish (trout.ts): some go round the pool together in a loose line, up one side and back across the clear; one sips at the surface now and then, one chases another; when the rabbits go off along the bank they all start; and
// three lie by the gravel where the fox comes, nose to the water that slides along it, till its shadow falls on them. Only twice in all does one leap the step.
const flees = POUNCE + 0.27, startled = SEE + 0.42, RUN = (x: number, z: number): [number, number] => { const k = smooth(-1.6, -2.3, x) * smooth(-8, -7, z); return [lerp(0.02, -0.33, k), lerp(0.16, 0.14, k)]; };
/** Round the pool: from one moment to another, for the one that is `behind` the first by so much of the way round. */
const round = (from: number, to: number, behind: number, out: number, deep: number, [cx, cz, a, b]: number[] = [-0.35, -5.2, 2.15, 0.95], turn = 17): Wish[] => Array.from({ length: Math.ceil((to - from) / 0.2) }, (_, i) => { const t = from + i * 0.2, q = 6.283 * (0.42 - behind + t / turn); return [t, cx + (a + out) * Math.cos(q), cz + (b + out) * Math.sin(q), deep, 1]; });
const LATER = [-0.5, -5.25, 1.8, 0.95];
const SWIM = shoal({ level: 0, current: RUN, floor: y, from: 0, to: SECS + 0.2, size: [0.66, 0.56, 0.6, 0.5, 0.58, 0.62, 0.52, 0.58], wishes: [
  [...round(0, startled, 0, 0, 0.17), [startled, -2.0, -5.3, 0.22, 2], ...round(startled + 1.5, flees + 0.1, 0.12, 0, 0.18, LATER), [flees + 0.1, 0.9, -4.1, 0.2, 2], ...round(flees + 1.6, SECS + 0.2, 0.5, 0, 0.18, LATER)],
  [...round(0, 2.5, 0.07, -0.2, 0.17), [2.5, -0.4, -4.2, 0.06, 1], ...round(3.0, startled + 0.06, 0.1, -0.2, 0.17), [startled + 0.06, -1.4, -5.9, 0.26, 2], ...round(startled + 1.6, flees + 0.16, 0.22, 0.1, 0.18, LATER), [flees + 0.16, 1.5, -5.0, 0.24, 2], ...round(flees + 1.7, SECS + 0.2, 0.62, 0, 0.18, LATER)],
  [...round(0, startled + 0.03, 0.17, 0.1, 0.19), [startled + 0.03, -1.2, -4.4, 0.2, 2], ...round(startled + 1.4, flees + 0.08, 0.32, -0.1, 0.18, LATER), [flees + 0.08, 0.6, -4.8, 0.2, 2], ...round(flees + 1.8, SECS + 0.2, 0.74, 0, 0.18, LATER)],
  [...round(0, 5.8, 0.5, 0.05, 0.2), [5.86, 0.9, -5.9, 0.22, 2], ...round(6.9, startled, 0.42, 0, 0.2), [startled, -0.9, -6.7, 0.3, 2], ...round(startled + 1.7, flees + 0.2, 0.68, 0, 0.2, LATER), [flees + 0.2, 0.9, -6.6, 0.3, 2]],
  [...round(0, 5.72, 0.45, 0, 0.18), [5.72, 1.6, -5.4, 0.2, 2], ...round(6.8, startled - 0.04, 0.33, 0.1, 0.19), [startled - 0.04, 0.0, -6.8, 0.3, 2], ...round(startled + 1.7, flees + 0.22, 0.78, 0.1, 0.19, LATER), [flees + 0.22, 1.7, -6.0, 0.28, 2]],
  // these three by the gravel
  [[0, -2.5, -5.35, 0.15, 0], [7.8, -2.6, -5.6, 0.15, 0], [flees, -0.8, -6.3, 0.3, 2]],
  [[0, -2.3, -6.3, 0.18, 0], [9.6, -2.85, -6.4, 0.14, 0], [14.35, -2.9, -6.45, 0.06, 0], [14.95, -2.85, -6.35, 0.14, 0], [flees - 0.03, -1.0, -5.3, 0.24, 2]],
  [[0, -3.1, -4.9, 0.13, 0], [12.2, -2.5, -5.0, 0.14, 0], [flees + 0.03, -0.7, -7.5, 0.36, 2]],
] });
// (each comes out from behind a stone and goes over aslant, so that one sees it from the side)
const step = (t: number, lies: [number, number], out: number, over: number) => leapt({ size: 0.62, t, g: falls(1.4), high: 0.3, lean: out > over ? -0.45 : 0.45, lies: [lies[0], -0.4, lies[1]], out: [mid(-10) + out, 0, -9.75], over: [mid(-12) + over, UP, -12.1], on: [mid(-15) + over * 1.2, UP - 0.2, -15.4], current: RUN, from: 0, to: SECS + 0.2 });
const LEAPS = [step(4.1, [2.75, -8.75], 1.15, -0.75), step(18.3, [-3.6, -9.0], -1.2, 0.8)], FISH_ALL = [...SWIM, ...LEAPS], FISH_SIZE = [0.66, 0.56, 0.6, 0.5, 0.58, 0.62, 0.52, 0.58, 0.6, 0.6];
/** Where one sips: a ring, and nothing thrown up. */
const SIPS: Hit[] = [[1, 2.95], [6, 14.85]].map(([k, t]) => { const p = SWIM[k].root(t).p; return { at: [p[0], 0, p[2]], t, go: [0, 0.2], hard: 0.34 }; });
const HITS: Hit[] = [...LEAPS.flatMap((l, i): Hit[] => { const t = [4.1, 18.3][i], a = l.root(t).p, b = l.root(t + l.T).p; return [{ at: [a[0], 0, a[2]], t, go: [l.v[0] * 0.3, l.v[2] * 0.3], hard: 0.5 }, { at: [b[0], UP, b[2]], t: t + l.T, go: [l.v[0] * 0.3, l.v[2] * 0.3], hard: 0.42 }]; }),
  // the fox comes down with all its weight on its fore feet, then its hind feet at the edge; and the paw it shakes
  ...[0, 0.05].map((d, i): Hit => { const [x, z] = FOX_WAY.at(LANDS + 0.1 * i), [gx, gz] = FOX_WAY.go(LANDS); return { at: [x - gz * 0.08 * (i ? -1 : 1), 0, z + gx * 0.08 * (i ? -1 : 1)], t: POUNCE + FLY + d, go: [2.6, 0.3], hard: 0.9 }; }),
  // (its hind feet, and the second jab)
  ...([[0.24, 0.05, 0.5], [0.42, PAST - 0.02, 0.55], [0.48, PAST + 0.12, 0.7]] as const).map(([d, s, hard]): Hit => { const [x, z] = FOX_WAY.at(LANDS + s); return { at: [x, 0, z], t: POUNCE + FLY + d, go: [1.8, 0.3], hard }; }), ...[1.82, 2.2].map((d): Hit => { const [x, z] = FOX_WAY.at(LANDS + PAST + 0.03); return { at: [x, 0.16, z], t: POUNCE + FLY + d, go: [1.1, 0.5], hard: 0.16 }; })];

const SUN = { az: 122, el: 40 };
/** It looks at the rabbits first, and then goes with the fox. */
const TURN = through([[0, 5.8, 0], [4.5, 5], [9.2, 1.6], [13.4, -8.6], [15.4, -9.6, 0], [20, -9.2, 0]]);
const camera = (t: number) => { const e = smooth(0, SECS, t), yaw = (TURN(t) * Math.PI) / 180, pitch = (lerp(2.6, 1.6, e) * Math.PI) / 180, at: V3 = [0.7 - 1.0 * e, 2.0 + 0.1 * e, 2.6 - 1.4 * e]; return { at, look: [at[0] + 20 * Math.sin(yaw) * Math.cos(pitch), at[1] + 20 * Math.sin(pitch), at[2] - 20 * Math.cos(yaw) * Math.cos(pitch)] as V3 }; };
const FRESH: Record<string, string[]> = { beech: ["#3c5a2a", "#648a38", "#96b44c", "#ccd67c"], birch: ["#4a662e", "#7a9440", "#a8b858", "#d6dc90"], oak: ["#38522a", "#5c7a38", "#889c4a", "#b8bf70"] };
const lum = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.6 * c[i + 1] + 0.1 * c[i + 2];
const dyed = (d: MeshData, cs: string[]): MeshData => { if (d.kind !== "foliage") return d; const o = Float32Array.from(d.colors), c = cs.map(hex); for (let i = 0; i < o.length; i += 3) { const u = clamp((lum(d.colors, i) - 0.13) / 0.42) * 2.999, k = Math.floor(u); o.set(mix(c[k], c[k + 1], u - k), i); } return { ...d, colors: o }; };
const TURF = hex("#64803c"), SHADE = hex("#3f5a34"), EARTH = hex("#6b5a42"), LITTER = hex("#94724a");
/** Where the bluebells stand. */
const bells = (x: number, z: number) => smooth(0.5, 0.64, n01(x / 5.5, z / 4.2, 41)) * smooth(0.7, 1.7, Math.abs(x - mid(z)) - half(z));

/** Where animals stand long enough to be looked at: less grass there. */
const FOX_STANDS = [-4, -3, -2, -1, 0].map((u) => { const p = FOX_ACT.root(u).p; return [p[0], p[2]] as [number, number]; });
const SPOTS: [number, number][] = [...RABBITS.flatMap((q) => [0.2, 4, 7.5].map((t) => { const p = q.root(t).p; return [p[0], p[2]] as [number, number]; })), ...[-4, -2, 0].map((u) => { const p = FOX_ACT.root(u).p; return [p[0], p[2]] as [number, number]; })];
/** The ways they go: nothing grows in them. */
const CLEAR: [number, number][] = [...RABBITS.flatMap((q) => Array.from({ length: 24 }, (_, i) => q.root(SEE + (i / 23) * (q.to - SEE)).p)), ...DEER.flatMap((d) => Array.from({ length: 40 }, (_, i) => d.a.root(-0.5 + (i / 39) * (d.end + 0.5)).p)), ...Array.from({ length: 30 }, (_, i) => FOX_ACT.root(-7.6 + (i / 29) * 8.4).p)].map((p) => [p[0], p[2]]);

function flows(s: Cast) {
  const R = rng(5), tufts: Tuft[] = [], flowers: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 11000; i++) {
    const a = lerp(-0.95, 0.95, R()), r = Math.sqrt(lerp(4, 40 * 40, R() ** 1.5)), x = Math.sin(a) * r, z = 2.6 - Math.cos(a) * r, h = s.ground(x, z), d = Math.abs(x - mid(z)) - half(z);
    if (d < 0.25 || n01(x / 3.5, z / 3.5, 14) < 0.28 || (SPOTS.some(([a, b]) => Math.hypot(a - x, b - z) < 0.95) && R() < 0.85)) continue;
    const c = tone(mix(TURF, hex("#93a04c"), 0.6 * R()), 0.8 + 0.5 * R()), k = bells(x, z);
    tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.2 * (0.5 + 1.0 * n01(x / 3, z / 3, 16)) * (d < 0.9 ? 1.7 : 1), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
    if (k > 0.3 && R() < k) flowers.push({ p: [x, h, z], slope: [0, 0], h: 0.3 * (0.8 + 0.5 * R()), c: tone(mix(hex("#5a62b8"), hex("#7a70c8"), R()), 0.85 + 0.35 * R()).map((v) => v ** 2.2) as V3, plume: 0 });
  }
  const hung: Shed[] = [];
  for (const t of TREES.slice(0, 9)) for (let i = 0; i < 9; i++) { const a = R() * 6.283, r = t.h * 0.35 * Math.sqrt(R()); hung.push({ at: [t.x + Math.cos(a) * r, t.h * lerp(0.4, 0.7, R()), t.z + Math.sin(a) * r], c: hex(["#a8b858", "#d6dc90", "#c0a860"][i % 3]) }); }
  // a kingfisher, down the brook, under the fallen tree and by us: blue, and gone
  const dart = along([{ p: [1.4, 2.2, -34], w: 0.02 }, { p: [0.4, 1.75, -24], w: 0.02 }, { p: [-0.6, 1.62, -16], w: 0.02 }, { p: [-0.9, 1.5, -11], w: 0.02 }, { p: [-1.4, 0.95, -6.5], w: 0.02 }, { p: [-3.4, 1.1, -2.6], w: 0.02 }, { p: [-8, 1.9, 1], w: 0.02 }]);
  return [
    flock({ way: dart, n: 1, span: 0.01, head: -11 * 6.6, speed: 11, size: 0.42, back: "#2c7ca8", belly: "#d08a4a", floor: 0 }),
    grasses(tufts, { blades: 9, seg: 3, wide: 0.24, seed: 1, thick: 0.01, shadow: false }),
    grasses(flowers, { blades: 6, seg: 3, wide: 0.2, seed: 2, thick: 0.026, shadow: false }),
    falling({ from: hung, size: 0.055, rest: { at: [-30, -50], side: 60, ground: (x, z) => Math.max(s.ground(x, z), Math.abs(x - mid(z)) < half(z) ? LEVEL(z) : -9) }, blown: (t) => 0.4 * t, until: 22 }),
    ...RABBITS.map((q, i) => beasts({ clips: [{ poses: q.pace.poses, loop: false }], make: (_c, u) => beast(RABBIT, q.pose(q.pace.t(u)), 2), tints: [["#ffffff", "#e8dccb", "#d2c4b2", "#fff4e4", "#dccdb8"][i]], sizes: [q.size], at: (_i, t) => ({ ...q.root(Math.min(t, q.to)), clip: 0, u: q.pace.u(t), gone: t >= q.to - 0.02 }), front: 0.6, rear: -0.75, middle: 0.5, head: 0.6, wet: [2.4, 11], pull: 0.55, swing: 0.5, open: true })),
    beasts({ clips: SQ_PACE.map((q) => ({ poses: q.poses, loop: false })), make: (c, u) => beast({ ...SQUIRREL, coat: hex("#a4643f"), belly: hex("#f2e8d6") }, SQUIRREL_ACTS[c].a.pose(SQ_PACE[c].t(u)), 2), tints: ["#ffffff"], sizes: [SQ.size], at: squirrelAt, front: 0.55, rear: -1.4, middle: 0.4, head: 0.55, wet: [2, 9], pull: 0.5, swing: 0.8, open: true }),
    ...DEER.map((d, i) => beasts({ clips: [{ poses: d.pace.poses, loop: false }], make: (_c, u) => beast(HIND, d.a.pose(d.pace.t(u)), 2), tints: [["#ffffff", "#f0dcc4"][i]], sizes: [d.size], at: deerAt(i), wet: [2.4, 12], pull: 0.65, swing: 0.6 })),
    beasts({ clips: [{ poses: FOX_PACE.poses, loop: false }], make: (_c, u) => beast(FOX, FOX_ACT.pose(FOX_PACE.t(u)), 2), tints: ["#ffffff"], sizes: [SIZES.fox], at: foxAt, front: 0.6, rear: -1.2, middle: 0.75, head: 0.7, wet: [2.2, 9], pull: 0.6, swing: 0.7 }),
    ...FISH_ALL.map((f, i) => beasts({ clips: [{ poses: FISH_POSES, loop: false }], make: (_c, u) => trout(f.bent(u * SECS), 2, i > 7 ? { back: "#474a34", side: "#ab9258", belly: "#efe2bc", fins: "#9a6a40" } : undefined), tints: [["#ffffff", "#e2d6c0", "#f4e6cc", "#d2ccb8"][i % 4]], sizes: [FISH_SIZE[i]], at: (_i, t) => ({ ...f.root(clamp(t, 0, SECS)), clip: 0, u: clamp(t / SECS), gone: i > 7 && t > [4.1, 18.3][i - 8] + 2.1 }), wet: [4.5, 16], pull: 0.35, front: 0.5, rear: -0.5, middle: 0, head: 0.25, swing: 0 })),
    // the step: one broad sheet and two threads beside it, and what they throw up
    fall({ top: [mid(STEP) - 0.2, UP + 0.03, STEP + 0.25], foot: [mid(STEP) - 0.2, 0, STEP + 0.85], wide: 2.6, along: [1, 0], strands: 26, colour: "#fbfffc", deep: "#3f6a66", seed: 3, out: 0.35, lift: 2.3 }),
    fall({ top: [mid(STEP) + 1.75, UP + 0.02, STEP + 0.2], foot: [mid(STEP) + 1.8, 0, STEP + 0.6], wide: 0.5, along: [1, 0], strands: 6, colour: "#f2f8f6", deep: "#4a7670", seed: 5, out: 0.25, lift: 2.3 }),
    spray({ hits: HITS, each: 40, most: 6000, colour: "#c4d4d2", size: 0.62 }),
    wakes({ hits: [...HITS, ...SIPS, ...Array.from({ length: 66 }, (_, i): Hit => ({ at: [mid(STEP) + 2.4 * (((i * 0.618) % 1) - 0.5), 0, STEP + 1.0], t: i * 0.36 - 2, go: [0, 0], hard: 0.45 }))], most: 400, colour: "#c2d4cc", v: [0.02, 0.4] }),
    mist({ from: [-0.9, 0, 0.9].map((x) => ({ at: [mid(STEP) + x, 0.25, STEP + 0.9] as V3, every: 0.5, size: 0.9, rise: 0.4, strength: 0.09 })), dark: "#8fa89c", bright: "#e8eee0", light: () => 0.6, life: 2.4 }),
  ];
}

const scene: Stage = {
  name: "By the brook",
  camera: { ...camera(0), fov: 46 },
  sun: { ...SUN, color: "#fff2c4", power: 7.4, reach: 30, centre: [0, 0, -13], gates: { rest: 0.05, above: [6.5, 13], at: [[4.9, -7.2, 2.6, 3.4, 10, 1.0], [-0.9, -10.6, 2.6, 2.2, 0, 0.9], [-6.6, -6.6, 2.4, 1.7, 0, 0.8], [-3.0, -15.8, 3.6, 0.9, 0, 0.7], [-2, -34, 13, 5, 0, 2], [-0.4, -5.0, 2.6, 1.7, 14, 1.1]] } },
  sky: { top: "#8cbcd4", low: "#eef4e0", glow: "#fff8d8", glowPower: 0.5 },
  ambient: { sky: "#a4c4c4", ground: "#5c6e3e", power: 1.8 },
  air: { color: "#a8c49a", glow: "#f0f0b4", density: 0.009, base: 0, fall: 40, start: 10, sky: 0.02, shafts: 0.026, spread: 0.3, skyLit: 0 },
  water: { level: 0, at: (_x, z) => LEVEL(z), shallow: "#5f8a70", deep: "#1c4a42", ripple: 0.55, size: 62, foam: 0.75, breeze: 0.5, rings: 0.12, clear: 0.95, net: 0.55, river: { v: [0.06, 0.55], white: (x, z) => clamp(0.8 * Math.exp(-(((z - STEP - 1.1) / 1.0) ** 2)) + 0.35 * smooth(-13.4, -11.8, z) * (z < STEP ? 1 : 0) + 0.12 * n01(x / 2, z / 2, 33)) } },
  ground: { y, far: 260, grain: 0.9, fine: [6, 40, 0.12],
    colour: (x, z, h, sl) => {
      const d = Math.abs(x - mid(z)) - half(z);
      let c = mix(TURF, SHADE, smooth(0.42, 0.72, n01(x / 6, z / 6, 21)));
      c = mix(c, LITTER, 0.7 * smooth(0.56, 0.76, n01(x / 4, z / 4, 22)));
      c = mix(c, mix(hex("#5c64a8"), SHADE, 0.45), 0.75 * bells(x, z) * smooth(0.7, 1.5, Math.min(...FOX_STANDS.map(([a, b]) => Math.hypot(a - x, b - z)))));
      c = mix(c, hex("#5a7a3a"), 0.8 * smooth(0.6, 1.2, sl) * smooth(2, 0.4, d));
      // (the brook's floor: pale gravel, with darker stones in it)
      const bed = mix(mix(hex("#a3a58f"), hex("#7f8871"), smooth(0.35, 0.7, n01(x / 1.7, z / 1.7, 25))), hex("#565f50"), 0.45 * smooth(0.6, 0.72, n01(x / 0.34, z / 0.34, 26)));
      return mix(mix(c, mix(EARTH, hex("#8a8672"), smooth(0.4, 0.7, n01(x / 0.8, z / 0.8, 24))), smooth(0.35, -0.1, d) + 0 * h), bed, smooth(0.0, -0.5, d));
    } },
  bloom: 1,
  ao: 1,
  grade: { exposure: 1.12, saturation: 1.05, contrast: 1.09, shadows: "#e2f0ee", lights: "#fffae0", vignette: 0.32 },
  build(s) {
    const R = rng(3);
    // (the crowns that hang into the picture are dressed with sprays: their own leaves are too large so near)
    const own = (t: (typeof TREES)[number]) => { const far = Math.hypot(t.x, t.z), parts = [MODELS[`painted-${t.kind}`](t.seed, { h: t.h, detail: far < 62 ? 2 : 1 })].flat().map((m) => dyed(m, FRESH[t.kind])); return far < 19 ? dressed(parts, { seed: t.seed + 1, dist: far, spice: ["#dfe08a"], ivy: t.kind === "beech" ? 0.4 : 0, full: 2.1 }).filter((m, i) => i >= parts.length || m.kind !== "foliage") : parts; };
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
    for (const [n, x, z, k, up] of [["boulder-limestone", mid(STEP) + 3.0, -11.5, 0.8, 0.1], ["boulder-limestone", mid(STEP) - 2.7, -11.5, 0.72, 0.1], ["stone-limestone", mid(STEP) + 1.25, -11.2, 1.2, 0.0], ["boulder-limestone", -2.9, -3.2, 0.5, 0], ["slab-limestone", 4.9, -2.7, 0.7, 0], ["boulder-limestone", 2.6, -7.8, 0.6, 0], ["stone-limestone", -2.6, -2.4, 1.0, 0], ["rubble-limestone", -4.6, -9.6, 0.8, 0]] as const) s.add([MODELS[`painted-${n}`](Math.round(x * 7 + 300), { detail: 2 })].flat(), { at: [x, Math.max(y(x, z), -0.25) - 0.08 + up, z], scale: k, turn: R() * 360, tint: "#b4c0a0", tag: "rocks" });
    // ferns where they frame it: under the beech, by the fallen tree, on the empty slope
    for (const [i, [x, z, k]] of [[5.4, -12.9, 1.1], [-5.6, -10.9, 1.1], [-6.9, -12.4, 1.3], [-4.6, -15.4, 1.0], [3.7, -13.0, 0.9], [-7.8, -9.9, 0.9]].entries()) for (const q of [MODELS["painted-fern"](i + 40, { detail: 2 })].flat()) s.add(q, { at: [x, y(x, z) - 0.05, z], scale: 1.9 * k, turn: 137 * i, tag: "under" });
    for (let i = 0, n = 0; i < 6000 && n < 46; i++) {
      const x = lerp(-20, 20, R()), z = lerp(-4, -42, R()), d = Math.abs(x - mid(z)) - half(z);
      if (d < 0.7 || inWay(x, z) || n01(x / 5, z / 5, 61) < 0.52 || CLEAR.some(([a, b]) => Math.hypot(a - x, b - z) < 1.7)) continue;
      const T = n % 5 === 4 ? "painted-hazel" : "painted-fern";
      for (const q of [MODELS[T](i, { detail: z > -18 ? 2 : 1, ...(T === "painted-hazel" ? { h: 2.2 } : {}) })].flat()) s.add(q, { at: [x, y(x, z) - 0.05, z], turn: R() * 360, tag: "under" });
      n++;
    }
  },
  flows,
  film: { secs: SECS, camera, wind: 0.36, blow: [-0.8, 0.4] },
};
export default scene;
