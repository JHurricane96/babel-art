// The fire land: hot springs that have built their own steps (`springs`), trees the fire has been through (`burnttree`), black glass rock (`glassrock`),
// a vent with its yellow crust (`firevent`), and the turf houses of those who live by the warmth (`warmhouse`).
// Each is a maker with measures: what is not given is drawn from the seed, so no two days have the same one.
import { Mesh, UP, add, along, clamp, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { stones } from "./painted-fjord";
import { built, quad, sheet, stick, timber, yard, type Yard } from "./painted-homes";
import { chunk, colours, dab, detailOf, h1, mottle, r_ } from "./painted-kit";
import { block, frame, type Block } from "./painted-rocks";
import { tufts } from "./painted-wayside";
import { running, type Sheet } from "../../painted/running";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
  num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  WOOD = colours("#4b4038", "#75675a", "#9c8f80");

// ------------------------------------------------------------ the springs

const SINTER = colours("#b9ab93", "#dccfb8", "#efe6d4"),
  DRY = colours("#8f887c", "#aca496", "#c4bcad");
/** Water by its heat, from the source (0) to the last and coolest (1): what the deep of a bowl looks like, and its shoal along the rim. Hot water is clear and blue; what lives in it, the cooler the more, makes it green, gold and rust. */
const DEEP = [hex("#0f4a86"), hex("#137f9e"), hex("#2f9c8c"), hex("#7f9455"), hex("#a5783f"), hex("#84492e")],
  SHOAL = [hex("#2ba6c4"), hex("#4fbfae"), hex("#8fbf6a"), hex("#c6a552"), hex("#a96f43"), hex("#844a38")],
  /** What lies round a bowl at the water's edge. */
  MAT = [hex("#d6c08a"), hex("#c9a162"), hex("#ad7a4c"), hex("#8a5340"), hex("#663c32")],
  part = (cs: V3[], t: number) => ramp(cs, clamp(t));
interface Basin { c: V3; a: number; /** Half as far across, and half as far out. */ w: number; q: number; deep: number; k: number; dry: boolean; id: number; /** 0 where the water comes up, 1 where it has cooled. */ cool: number }
/** The measures of one: how many steps and how high each, how far round and how far out they go, how much has run dry, lived by or not. (Few, broad and low: one comes by with one's eyes 4 to 5 m up, and it is the water one is to see, not the walls.) */
export function springPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 7919 + 31), n = Math.round(num(P.steps, 3.5 + R() * 1.25)), drop = num(P.drop, r_(R, 0.36, 0.54)), H = drop * (n - 1) + 0.36, out = num(P.out, r_(R, 4.2, 5.6)), top = r_(R, 4.2, 6), half = num(P.round, r_(R, 0.85, 1.25)), side = num(P.side, r_(R, -0.3, 0.3)),
    age = num(P.age, R() ** 1.5 * 0.14), lived = num(P.lived, R() < 0.45 ? 1 : 0) > 0.5, ph = R() * 9, basins: Basin[] = [], off = (a: number) => Math.abs(Math.atan2(Math.sin(a - side), Math.cos(a - side)));
  /** How far out a step goes toward `a`, in shares: long tongues here, short ones there. */
  const far = (a: number) => 1 + 0.13 * Math.sin(2 * a + ph) + 0.1 * Math.sin(3 * a + ph * 2.3), at = (a: number, lev: number): number => top + out * lev * (1 + 0.07 * lev) * far(a), height = (lev: number) => H - drop * lev;
  basins.push({ c: [0, H, 0], a: side, w: top * r_(R, 0.95, 1.12), q: top * r_(R, 0.92, 1.05), deep: 1.35 * drop, k: 0, dry: false, id: 1, cool: 0 });
  for (let k = 1; k < n; k++) {
    // (each step reaches further round than the one above it)
    const wide = half * lerp(0.72, 1.05, k / (n - 1)); let a = side - wide;
    while (a < side + wide) {
      const r = at(a, k), w = Math.min(0.55 * r, r_(R, 0.6, 1.25) * out), step = (1.56 * w) / r, m = a + step / 2, rm = at(m, k), q = 0.5 * (rm - at(m, k - 1)) + r_(R, 0.75, 1.15) * 0.45 * out;
      a += step; if (off(m) > wide + 0.12) continue;
      basins.push({ c: [Math.cos(m) * (rm - q), height(k + (k === n - 1 ? r_(R, -0.4, 0.12) : r_(R, -0.4, 0.3))), Math.sin(m) * (rm - q)], a: m, w, q, deep: k === n - 1 ? 1.2 : 1.5 * drop, k, dry: off(m) > 0.75 && k > 1 && h1(Math.floor(m * 1.3 + ph) * 7.7 + ph) < age, id: k * 31 + basins.length, cool: clamp(((k + r_(R, -0.3, 0.3)) / (n - 1)) ** 1.6 * 0.92) });
    }
  }
  /** The mound of old crust it has all come out of: under the bowls in front, and down to the ground in a long slope behind. */
  const front = (a: number) => smooth(1.05 * half + 0.55, 1.05 * half + 0.05, off(a)), back = (a: number) => (1.5 + 0.3 * Math.sin(a * 3 + ph)) * H + 3.5, end = (a: number) => lerp(top + back(a), at(a, n - 1) + 0.4, front(a)),
    mound = (a: number, r: number) => {
      // (in front it goes down with the steps, and is well under the water of each: only where a bowl is missing does it show)
      let lev = 0; while (lev < n - 1 && at(a, lev) - 1.3 < r) lev++; const t = clamp((r - 0.7 * top) / (back(a) + 0.3 * top)), fall = height(lev) - 0.75 * drop, slope = (H - 0.25 * drop) * (1 - t * t * (3 - 2 * t)) + 0.1 * Math.sin(r * 1.9 + 1.5 * Math.sin(a * 4 + ph)) * Math.sin(t * Math.PI);
      return lerp(slope, fall, front(a));
    };
  return { n, drop, H, out, top, half, side, age, lived, ph, basins, far, at, height, off, front, end, mound };
}
/** Where steam rises from a `springs`, in its own frame, strongest first. */
export const springSteam = (seed: number, P: Params = {}): V3[] => { const S = springPlan(seed, P), o = S.top * 0.6, at = (k: number): V3 => [o * Math.cos(S.ph + k * 2.1), S.H + 0.1, o * Math.sin(S.ph + k * 2.1)]; return [at(0), at(1), at(2), ...S.basins.filter((b) => b.k && !b.dry).sort((a, b) => a.cool - b.cool).slice(0, 6).map((b) => add(b.c, [0, 0.1, 0]))]; };
/** How far a `springs` reaches from its middle, and how high it is. */
export const springFoot = (seed: number, P: Params = {}) => { const S = springPlan(seed, P); return { r: Math.max(...steps(0, TAU, 24).map(S.end)) + 1, h: S.H }; };

const springs: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = springPlan(seed, P), { ph } = S, falls: Sheet[] = [], W = yard(seed, P);
  for (const b of S.basins) basin(Y, W, b, S, falls);
  // ---- The mound, and the crust it has laid over the ground: thin, pale, running out in tongues, gold and rust where warm water still creeps over it
  const E = yard(seed, P), na = [30, 72, 150][D], tongue = (a: number) => (2.4 + 0.3 * S.out + 2 * Math.max(0, Math.sin(a * 5 + ph * 3 + 0.9 * Math.sin(a * 3))) + 1.1 * Math.sin(a * 9 + ph * 2) + (D > 1 ? 0.5 * Math.sin(a * 23 + ph) : 0)) * lerp(0.7, 1.15, S.front(a));
  sheet(E.m, steps(0, TAU, na), [...steps(0.12, 1, [7, 15, 30][D]), ...[0.25, 0.5, 0.75, 1, 1.3].map((v) => 1 + v)], (a, v) => {
    const e = S.end(a), r = v <= 1 ? e * v : e + tongue(a) * (v - 1), y1 = 0.2; return [Math.cos(a) * r, v <= 1 ? Math.max(0.2, S.mound(a, r)) : lerp(y1, -0.1, (v - 1) ** 0.7) + (v > 2.1 ? -1 : 0.03 * Math.sin(a * 37 + v * 5) * (2 - v)), Math.sin(a) * r];
  }, () => UP, (p, a, v) => {
    // (streaks run from the middle outward, as the water did)
    const run = 0.5 + 0.5 * Math.sin(a * 23 + ph + 1.7 * Math.sin(a * 9 + ph * 2) + 0.12 * v), run2 = 0.5 + 0.5 * Math.sin(a * 7 + ph * 3 + Math.sin(a * 17)), f = S.front(a), low = smooth(0.55, 1.2, v), old = mix(ramp(DRY, 0.35 + 0.5 * run2), ramp(SINTER, 0.3 + 0.5 * run), 0.35 + 0.4 * f), warm = part(MAT, 0.25 + 0.6 * low + 0.25 * (run - 0.5)),
      wet = f * smooth(0.45, 0.8, 0.55 * run + 0.6 * run2) * low, c = mix(old, warm, Math.max(0.85 * wet, 0.75 * f * smooth(0.6, 1, v)));
    // (behind, ash and earth have come over it again; and all round it goes over into the ground without an edge)
    const earth = mix(hex("#58403f"), hex("#352c30"), 0.7 * run2), gone = Math.max(smooth(0.94, 1.42, v + 0.45 * (run - 0.5) + 0.3 * (run2 - 0.5)), (1 - f) * smooth(0.3, 0.85, v + 0.35 * (run2 - 0.5) + 0.2 * (run - 0.5)));
    return tone(mix(c, earth, 0.95 * gone), mottle(p, 1.7, ph));
  });
  // trees the crust has killed and bleached: they stood here before the water came this way
  const R = rng(Math.floor(seed) * 97 + 5), dead = [2, 3, 4][D] + Math.floor(R() * 2);
  for (let i = 0; i < dead; i++) { const a = S.side + (i % 2 ? 1 : -1) * (S.half * 1.05 + r_(R, 0.45, 1.5)), r = S.end(a) * r_(R, 0.6, 0.98); snagged(Y, [Math.cos(a) * r, S.mound(a, r) - 0.4, Math.sin(a) * r], r_(R, 2.4, 5.5), i * 3.1 + ph); }
  if (S.lived) bathing(Y, S);
  return [...built(Y, [0, 0], 2.5), ...built(E, [0, 0], 0), ...built(W, [0, 0], 0).map((m) => ({ ...m, kind: "pool" as const })), ...(falls.length ? [running(falls)] : [])];
};
/** One bowl: a round rim, the wall it has let down itself, bellied and hung with folds, and the water that stands in it to the brim. */
function basin(Y: Yard, W: Yard, b: Basin, S: ReturnType<typeof springPlan>, falls: Sheet[]) {
  const D = Y.detail, e = (k: number) => h1(b.id * 2.7 + k * 3.9 + S.ph), size = Math.sqrt(b.w * b.q), many = Math.max(1, Math.sqrt(S.basins.length / 13)), N = Math.max([10, 20, 34][D], Math.round((TAU * size) / ([1.9, 0.62, 0.34][D] * many))), O = azel(b.a, 0), T: V3 = [-O[2], 0, O[0]], ps = [0, 1, 2, 3, 4, 5].map((k) => 9 * e(k + 20));
  /** Its outline: round, with a few broad bays. */
  const r = (t: number) => 1 + 0.055 * Math.sin(2 * t + ps[0]) + 0.05 * Math.sin(3 * t + ps[1]) + 0.035 * Math.sin(5 * t + ps[2]) + 0.02 * Math.sin(8 * t + ps[3]), y = b.c[1], brim = 0.18 + 0.035 * size, /** Its folds: broad enough to be told from the way. */ lap = Math.max(5, Math.round(Math.min(4 + 1.4 * size, (2.6 * size) / many))),
    /** Where the water goes over: the rim is lowest there, and the wall stained. */
    spill = (t: number) => (b.dry ? 0 : smooth(0.35, 0.95, 0.5 + 0.5 * Math.cos(t + 0.9 * (e(5) - 0.5)) * 0.8 + 0.3 * Math.sin(3 * t + ps[4]))),
    P = (t: number, more: number, h: number): V3 => { const c = Math.cos(t), s = Math.sin(t), n = norm([c / b.q, 0, s / b.w]); return along([b.c[0], h, b.c[2]], O, c * b.q * r(t) + n[0] * more, T, s * b.w * r(t) + n[2] * more); },
    // from the water's edge over the round of the rim (0 to 1), and down the wall (1 to 2): outward and up, in m
    prof = (v: number, t: number): [number, number] => {
      const hi = brim * (0.34 - 0.2 * spill(t)) * (1 + 0.25 * Math.sin(t * lap + ps[5]));
      if (v <= 1) { const q = v * Math.PI * 0.86; return [-brim * 0.62 * Math.cos(q) - 0.18 * brim, hi * Math.sin(q) - 0.02 * (1 - v)]; }
      const d = v - 1, bell = 0.55 * S.drop * (0.75 * Math.sin(Math.min(1, d * 1.25) * Math.PI * 0.5) + 0.75 * d ** 3), fold = (D > 1 ? 1 : 0.5) * (0.11 + 0.045 * size) * Math.sin(t * lap + ps[5]) * smooth(0, 0.35, d) + 0.05 * Math.sin(t * lap * 2.3 + ps[0]) * smooth(0.1, 0.5, d);
      return [0.38 * brim + bell + fold, 0.4 * hi - 0.02 * v - d ** 0.92 * b.deep];
    };
  const pale = b.dry ? DRY : SINTER, vs = [[0, 0.6, 1.15, 2], [0, 0.35, 0.7, 1, 1.18, 1.45, 1.72, 2], [0, 0.2, 0.4, 0.6, 0.8, 1, 1.1, 1.25, 1.42, 1.6, 1.8, 2]][D];
  sheet(Y.m, steps(0, TAU, N), vs, (t, v) => { const [o, h] = prof(v, t); return P(t, o, y + h); }, (t, v) => { const c = Math.cos(t), s = Math.sin(t); return norm(along(along(along([0, 0, 0], O, c), T, s), UP, v < 1 ? 1.6 : 0.2)); }, (p, t, v) => {
    const f = 0.5 + 0.5 * Math.sin(t * lap + ps[5]), run = spill(t) * (0.45 + 0.55 * smooth(0.25, 0.8, 0.5 + 0.5 * Math.sin(t * lap * 0.5 + ps[1]))), c = ramp(pale, 0.6 + 0.35 * f - 0.25 * smooth(1.1, 2, v)), stain = part(MAT, 0.12 + 0.75 * b.cool + 0.25 * (f - 0.5));
    return tone(mix(c, stain, b.dry ? 0.06 : clamp(0.3 + 0.75 * run * smooth(0.45, 1.2, v) + 0.3 * b.cool)), mottle(p, 0.9, S.ph) * lerp(1.03, 0.86, smooth(1, 2, v)) * lerp(1, 0.84 + 0.16 * f, smooth(0.9, 1.4, v)));
  }, { open: (p) => lerp(0.6, 1, smooth(y - b.deep, y - 0.1, p[1])) });
  // what stands in it, or the cracked floor of one that has run dry
  const ks = [[1, 0.6], [1, 0.88, 0.66, 0.34], [1, 0.93, 0.82, 0.66, 0.45, 0.22]][D], M = b.dry ? Y.m : W.m, edge = (t: number) => prof(0.08, t)[0], tint = (k: number, t: number): V3 => {
    if (b.dry) return tone(ramp(DRY, 0.55 + 0.4 * (h1(Math.round(t * 7) * 3.1 + k * 17 + b.id) - 0.5)), 1);
    // (rings: the shoal along the rim takes the color of what is cooler, inward it goes deep)
    const c = clamp(b.cool + (b.k ? 0.12 : 0.62) * smooth(0.74, 1, k + 0.05 * Math.sin(5 * t + ps[1]))), d = smooth(0.97, 0.4, k + 0.06 * Math.sin(3 * t + ps[2])); return mix(part(SHOAL, c), part(DEEP, clamp(c - 0.05)), d);
  };
  const level = y + (b.dry ? -0.16 : 0.02), w = ks.map((k) => Array.from({ length: N }, (_, i) => { const t = (i / N) * TAU, q = P(t, edge(t), level); return M.v([lerp(b.c[0], q[0], k), level - (b.dry ? 0.1 * (1 - k) : 0), lerp(b.c[2], q[2], k)], tint(k, t), UP, 0, 1); })), mid = M.v([b.c[0], level - (b.dry ? 0.1 : 0), b.c[2]], tint(0, 0), UP, 0, 1);
  for (let j = 0; j + 1 < w.length; j++) for (let i = 0; i < N; i++) M.quad(w[j][(i + 1) % N], w[j][i], w[j + 1][i], w[j + 1][(i + 1) % N]);
  for (let i = 0; i < N; i++) M.tri(w[w.length - 1][(i + 1) % N], w[w.length - 1][i], mid);
  // where it runs over: a few thin threads down the wall, to the bowl below
  if (!b.dry && D && b.k < 2) for (let g = 0, most = b.k ? 1 : 3; g < most; g++) {
    const at = lerp(-0.85, 0.85, (g + 0.15 + 0.7 * e(6 + g)) / most); if (spill(at) < 0.35) continue;
    const wide = r_(() => e(9 + g), 0.14, 0.3), cols = D === 2 ? 3 : 2, vv = D === 2 ? steps(0.3, 1.86, 9) : [0.3, 0.75, 1.1, 1.4, 1.85];
    falls.push({ wide: wide * 2.2, to: [O[0], 0.6, O[2]], far: (q) => 0.2 + 0.3 * q, p: vv.map((v) => Array.from({ length: cols + 1 }, (_, i): V3 => { const t = at + ((i / cols - 0.5) * wide * (1 + 0.5 * (v - 0.3))) / b.w, [o, h] = prof(v, t); return P(t, o + 0.045, y + h + (v < 1 ? 0.04 : 0.01)); })) });
  }
}
/** A bleached trunk that has stood dead for long: bent a little, a few arms broken off. */
function snagged(Y: Yard, c: V3, H: number, id: number) {
  const D = Y.detail, a = h1(id) * TAU, L = azel(a, 0), bend = 0.05 + 0.12 * h1(id * 3), n = [2, 4, 8][D], at = (t: number): V3 => along(add(c, [0, H * t, 0]), L, H * bend * t * t + 0.05 * H * Math.sin(t * 5 + id) * t), r = (t: number) => 0.026 * H * (1 - 0.72 * t) + 0.02, bone = colours("#8f8678", "#b7ae9e", "#d6cfc0");
  tube(Y.m, { p: steps(0, 1, n).map(at), r: steps(0, 1, n).map(r), w: steps(0, 0, n) }, [3, 5, 7][D], (i, k, p) => tone(ramp(bone, 0.5 + 0.5 * (h1(k * 3.7 + id) - 0.5)), mottle(p, 0.5, id) * (i ? 1 : 0.85)));
  if (D) for (let i = 0, k = 3 + Math.floor(4 * h1(id * 5)); i < k; i++) { const t = lerp(0.38, 0.94, (i + 0.6 * h1(i + id)) / k), w = azel(a + i * 2.4 + h1(i * 5 + id), 0.25 + 0.5 * h1(i * 7 + id)), l = H * (0.1 + 0.16 * h1(i * 9 + id)) * (1.2 - t), p = at(t), q = along(p, w, l), e = along(add(q, [0, 0.25 * l, 0]), w, 0.45 * l); stick(Y, p, q, r(t) * 0.6, r(t) * 0.42, bone[1]), stick(Y, q, e, r(t) * 0.42, 0.008, bone[2]); }
}
/** Where people come to bathe: a floor of planks at the edge of a low basin, a roof on four posts against the wind, a cloth or two hung to dry. */
function bathing(Y: Yard, S: ReturnType<typeof springPlan>) {
  const D = Y.detail, way = h1(S.ph * 7) < 0.5 ? 1 : -1, b = S.basins.filter((b) => b.k === S.n - 1 && !b.dry).sort((p, q) => way * (q.a - p.a))[0] ?? S.basins[0], a = b.a, O = azel(a, 0), T: V3 = [-O[2], 0, O[0]], y = b.c[1] + 0.32, c: V3 = along([b.c[0], y, b.c[2]], O, b.q + 1.1), L = 3.2, W = 2.3, P = (l: number, o: number, h = 0): V3 => along(add(c, [0, h, 0]), T, l, O, o);
  for (let i = 0, n = [2, 6, 12][D]; i < n; i++) { const o = lerp(-W / 2, W / 2, (i + 0.5) / n); timber(Y, P(-L / 2 - 0.1 * h1(i), o), P(L / 2 + 0.12 * h1(i * 3), o), (W / n) * 0.94, 0.07, tone(ramp(WOOD, 0.3 + 0.6 * h1(i * 5 + S.ph)), 1)); }
  const posts: [number, number][] = [[-L / 2 + 0.15, -W / 2 + 0.1], [L / 2 - 0.15, -W / 2 + 0.1], [L / 2 - 0.15, W / 2 - 0.1], [-L / 2 + 0.15, W / 2 - 0.1]];
  posts.forEach(([l, o], i) => stick(Y, [P(l, o)[0], -1, P(l, o)[2]], P(l, o, o < 0 ? 2.35 : 1.95), 0.085, 0.07, WOOD[i % 2 ? 1 : 0]));
  const eave = (l: number, o: number): V3 => P(l, o, lerp(2.42, 1.9, (o + W / 2) / W));
  for (const o of [-W / 2, W / 2]) timber(Y, eave(-L / 2 - 0.3, o), eave(L / 2 + 0.3, o), 0.1, 0.1, WOOD[1]);
  for (let i = 0, n = [3, 7, 14][D]; i < n; i++) { const l = lerp(-L / 2 - 0.3, L / 2 + 0.3, (i + 0.5) / n); timber(Y, add(eave(l, -W / 2 - 0.35), [0, 0.09, 0]), add(eave(l, W / 2 + 0.4 + 0.15 * h1(i * 3.3)), [0, 0.09, 0]), ((L + 0.6) / n) * 0.96, 0.05, tone(ramp(WOOD, 0.25 + 0.7 * h1(i * 7 + S.ph)), 1.02)); }
  // the cloths, on the rail between two posts
  const rail = [P(-L / 2 + 0.15, W / 2 - 0.1, 1.35), P(L / 2 - 0.15, W / 2 - 0.1, 1.35)]; stick(Y, rail[0], rail[1], 0.03, 0.03, WOOD[2]);
  if (D) [["#a8483a", 0.24, 0.5], ["#c9b78f", 0.55, 0.4], ["#4f6f82", 0.8, 0.45]].forEach(([c0, u, w], i) => sheet(Y.leaf, steps(-0.5, 0.5, D === 2 ? 6 : 2), steps(0, 1, D === 2 ? 5 : 2), (x, v) => add(add(mix(rail[0], rail[1], Number(u) + (x * Number(w)) / L), mul(O, 0.04 + 0.05 * Math.sin(x * 11 + i) * v)), [0, 0.03 - v * (0.85 + 0.1 * i), 0]), () => O, (_p, x, v) => tone(hex(String(c0)), 0.9 + 0.12 * Math.sin(x * 11 + i + 1) - 0.05 * v), { wind: (_x, v) => 0.5 * v }));
}

// ------------------------------------------------------------ trees the fire has been through

const CHAR = colours("#1d1a1b", "#322c2b", "#4d4541"),
  SILVER = colours("#77706a", "#a19a92"),
  HEART = colours("#5e3b28", "#8c5f3f", "#b98a5e");
/** How one stands: how tall, how thick, how far it leans, where it is broken off (1: not at all), fallen or not, whether green comes again at its foot. */
const burnttree: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 5227 + 17), H = num(P.h, r_(R, 5, 13)), stout = r_(R, 0.02, 0.036), broke = R() < 0.55 ? r_(R, 0.32, 0.72) : 1, fell = num(P.fell, R() < 0.2 ? 1 : 0) > 0.5, lean = fell ? r_(R, 1.42, 1.5) : r_(R, 0, 0.2) + (R() < 0.2 ? 0.28 : 0), yaw = R() * TAU, bow = r_(R, -0.12, 0.12), ph = seed * 2.3, green = num(P.green, R() < 0.5 ? 1 : 0) > 0.5, r0 = H * stout;
  const L = azel(yaw, 0), S: V3 = [-L[2], 0, L[0]], c = Math.cos(lean), s = Math.sin(lean), lift = fell ? r0 * 1.6 : 0, put = (x: number, y: number, z: number): V3 => along([0, lift + y * c - x * s * (fell ? 1 : 0), 0], L, y * s + x * c, S, z);
  const top = H * broke, axis = (t: number): V3 => put(H * bow * Math.sin(t * broke * Math.PI) * 0.6, top * t, 0.05 * H * Math.sin(t * broke * 5 + ph) * t), r = (t: number) => Math.max(0.03, r0 * (1 - 0.8 * (t * broke) ** 0.9)) * (1 + 0.5 * smooth(0.09, 0, t * broke)), n = [4, 9, 20][D], sides = [5, 8, 14][D];
  // charcoal in small blocks up and round; where the bark has come off it is silver
  const skin = (p: V3, i: number, k: number): V3 => { const bare = smooth(0.58, 0.72, 0.5 + 0.5 * Math.sin(k * (TAU / sides) * 2 + ph + 0.25 * i) * Math.sin(i * 0.37 + ph * 1.7)), q = h1(k * 5.1 + i * 3.7 + ph); return mix(tone(ramp(CHAR, 0.15 + 0.75 * q), 1), ramp(SILVER, q), 0.8 * bare); };
  tube(Y.m, { p: steps(0, 1, n).map((t) => (t || fell ? axis(t) : put(0, -0.9, 0))), r: steps(0, 1, n).map(r), w: steps(0, 0, n) }, sides, (i, k, p) => skin(p, i, k), { relief: (i, k) => 1 + [0, 0.05, 0.09][D] * (h1(k * 7.3 + i * 2.1 + ph) - 0.5) + 0.05 * Math.sin(k * 2.2 + i * 0.7), lobes: (i) => 0.55 * smooth(0.12, 0, (i / n) * broke), capColour: HEART[1], capRim: CHAR[0], capStart: fell });
  // broken off: splinters of its red heart stand up from the break
  if (broke < 1) for (let i = 0, k = [2, 5, 9][D]; i < k; i++) { const a = (i / k) * TAU + ph, q = r(1) * (0.25 + 0.6 * h1(i * 3.1 + ph)), e = axis(1), u = norm(along(axis(1), axis(0.93), -1)), f = norm(along(L, S, Math.tan(a) * 0.4)), w: V3 = along([0, 0, 0], norm(along(L, u, -dot(L, u))), Math.cos(a) * q, S, Math.sin(a) * q); void f; const b = add(e, w), l = r(1) * (0.9 + 3.4 * h1(i * 7.7 + ph) ** 2); stick(Y, along(b, u, -0.2), along(b, u, l), r(1) * 0.24, 0.012, i % 3 ? HEART[i % 2] : CHAR[1], { sides: D ? 4 : 3 }); }
  // arms: thick ones low broken short, thin ones above crooked and bare
  const arms = Math.round([4, 8, 12][D] * r_(R, 0.7, 1.2));
  for (let i = 0; i < arms; i++) {
    const t = lerp(0.24, 0.97, (i + 0.7 * R()) / arms), b = axis(t), a = i * 2.4 + R() * 1.2, up = r_(R, 0.05, 0.75), w = norm(add(add(mul(put(1, 0, 0), 1), mul(put(0, 0, 0), -1)), [0, 0, 0])), dir = norm(along(along([0, 0, 0], w, Math.cos(a), S, Math.sin(a)), norm(along(axis(Math.min(1, t + 0.05)), axis(t - 0.05), -1)), up)), l = H * r_(R, 0.05, 0.22) * (1.25 - 0.7 * t * broke) * (R() < 0.3 ? 0.35 : 1);
    const m1 = add(along(b, dir, l * 0.5), [0, 0.04 * l, 0]), m2 = add(along(m1, dir, l * 0.5), [0, (fell ? 0.1 : 0.22) * l, 0]), q = r(t) * r_(R, 0.32, 0.55); if (fell && (m2[1] < 0.02 || m1[1] < 0.02)) continue;
    tube(Y.m, { p: [b, m1, m2], r: [q, q * 0.72, l > 0.07 * H ? 0.012 : q * 0.55], w: [0, 0, 0] }, [3, 4, 6][D], (j, k) => tone(ramp(CHAR, 0.3 + 0.6 * h1(j * 3 + k * 5 + i)), 1), { capColour: HEART[1] });
    if (D && l > 0.08 * H) for (let j = 0; j < (D === 2 ? 4 : 2); j++) { const f = mix(m1, m2, 0.1 + 0.22 * j), g = norm(along(dir, azel(R() * TAU, 0.5), 0.9)), k = l * r_(R, 0.16, 0.42); stick(Y, f, along(f, g, k), q * 0.34, 0.008, CHAR[1], { sides: 3 }); }
  }
  // roots of the fallen one, up in the air with the earth still in them
  if (fell) for (let i = 0, k = [5, 9, 15][D]; i < k; i++) { const a = (i / k) * TAU + 0.4 * R(), l = r0 * r_(R, 1.6, 4.2), o = add(put(0, -0.45 * l * R(), 0), along([0, 0, 0], [0, 1, 0], Math.cos(a) * l * 0.55, S, Math.sin(a) * l * 0.55)), e = add(o, along([r_(R, -0.3, 0.3) * l, 0, r_(R, -0.3, 0.3) * l], [0, 1, 0], Math.cos(a + 0.5) * l * 0.45, S, Math.sin(a + 0.5) * l * 0.45)), c = tone(ramp(CHAR, 0.5 + 0.5 * R()), 1.1), low = (p: V3): V3 => [p[0], Math.max(-0.4, p[1]), p[2]]; stick(Y, axis(0), low(o), r0 * 0.42, r0 * 0.2, c), stick(Y, low(o), low(e), r0 * 0.2, 0.015, c); if (D && i % 2) chunk(Y.m, low(mix(axis(0), o, 0.6)), [r0 * 0.7, r0 * 0.6, r0 * 0.7], i * 3.7 + ph, EARTH[i % 4 ? 0 : 1], true); }
  if (D) for (let i = 0; i < 5; i++) { const a = R() * TAU, d = r0 * r_(R, 1.6, 5), l = r_(R, 0.4, 1.5), b = along([0, 0.05, 0], azel(a, 0), d + 0.4); stick(Y, b, along(b, azel(a + r_(R, 0.6, 2.4), 0.03), l), 0.05, 0.02, CHAR[i % 3], { cut: HEART[1] }); }
  // green again from the roots
  if (green && D) for (let i = 0, k = D === 2 ? 46 : 16; i < k; i++) { const a = R() * TAU, d = r0 * r_(R, 1.1, 2.6), b = along([0, 0.03, 0], azel(a, 0), d), u = norm(along(UP, azel(a + r_(R, -0.6, 0.6), 0), r_(R, 0.2, 0.9))), l = r_(R, 0.25, 0.75); dab(Y.leaf, b, along(b, u, l), azel(a + 1.57, 0), D === 2 ? 0.075 : 0.16, norm(along(UP, azel(a, 0), 0.4)), hex("#46562c"), ramp(colours("#5f7436", "#7d8a44", "#a09a58"), R()), 0, 0.5); }
  return built(Y, [0, 0], 0.6);
};

// ------------------------------------------------------------ black glass

const GLASS = colours("#131217", "#201e27", "#33323d"),
  RUST = colours("#2c1816", "#4b2620"),
  SHEEN = hex("#7f8a9c"),
  FROST = hex("#8b8994");
/** Black glass that came up with the fire: leaning blocks with flat breaks, each a shallow shell with a thin bright edge; red-brown bands run through some. */
// (glass gives the sky back where it looks a certain way: two such ways, painted on, as a painter would)
const SKY1 = norm([0.5, 0.75, 0.35]), SKY2 = norm([-0.45, 0.5, -0.7]);
const glassrock: Model = (seed, P) => {
  const D = detailOf(P), R = rng(Math.floor(seed) * 3571 + 7), H = num(P.h, r_(R, 1.6, 5)), n = 3 + Math.floor(R() * 4), red = num(P.red, R() ** 1.3), ph = seed * 1.7, m = new Mesh("solid"), lean = R() * TAU;
  for (let i = 0; i < n; i++) {
    // one block: what is left between a dozen or two of flat breaks, taller than broad, most of them leaning the same way
    const h = H * (i ? r_(R, 0.28, 0.8) : 0.62), a = i * 2.2 + R(), d = i ? H * r_(R, 0.24, 0.52) : 0, tip = r_(R, 0.05, 0.42), w0 = azel(lean + r_(R, -0.7, 0.7), 0), up = norm([w0[0] * tip, 1, w0[2] * tip]), y = R() * TAU, x0 = azel(y, 0), x = norm(along(x0, up, -dot(x0, up))), z: V3 = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]], c: V3 = [Math.cos(a) * d, h * 0.45, Math.sin(a) * d], rx = h * r_(R, 0.3, 0.5), ry = h * r_(R, 0.75, 1), rz = h * r_(R, 0.26, 0.45);
    const cuts = [5, 9, 15][D], planes: { n: V3; d: number }[] = Array.from({ length: 6 + cuts }, (_, k) => { const u: V3 = k < 6 ? norm([(k === 0 ? 1 : k === 1 ? -1 : 0) + r_(R, -0.22, 0.22), (k === 2 ? 1 : k === 3 ? -1 : 0) + r_(R, -0.22, 0.22), (k === 4 ? 1 : k === 5 ? -1 : 0) + r_(R, -0.22, 0.22)]) : norm([r_(R, -1, 1), r_(R, -0.25, 1), r_(R, -1, 1)]), e = Math.hypot(u[0] * rx, u[1] * ry, u[2] * rz), nn = norm([0, 1, 2].map((q) => x[q] * u[0] + up[q] * u[1] + z[q] * u[2]) as V3); return { n: nn, d: e * (k < 6 ? r_(R, 0.92, 1.05) : r_(R, 0.72, 0.98)) }; });
    planes.forEach((p, k) => {
      const s0 = norm(Math.abs(p.n[1]) > 0.9 ? [1, 0, 0] : [p.n[2], 0, -p.n[0]]), s1: V3 = norm(along(s0, p.n, -dot(s0, p.n))), t1: V3 = [p.n[1] * s1[2] - p.n[2] * s1[1], p.n[2] * s1[0] - p.n[0] * s1[2], p.n[0] * s1[1] - p.n[1] * s1[0]], b = 3 * h, o = mul(p.n, p.d);
      let poly: V3[] = [along(o, s1, -b, t1, -b), along(o, s1, b, t1, -b), along(o, s1, b, t1, b), along(o, s1, -b, t1, b)];
      planes.forEach((q, e) => { if (e === k || poly.length < 3) return; const out: V3[] = []; poly.forEach((v, g) => { const w = poly[(g + 1) % poly.length], dv = dot(v, q.n) - q.d, dw = dot(w, q.n) - q.d; if (dv <= 0) out.push(v); if (dv * dw < 0) out.push(mix(v, w, dv / (dv - dw))); }); poly = out; });
      if (poly.length < 3) return; const mid = mul(poly.reduce((q, v) => add(q, v), [0, 0, 0] as V3), 1 / poly.length), wide = Math.max(...poly.map((v) => Math.hypot(v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]))); if (wide < 0.02 * H) return;
      const id = i * 31 + k, band = Math.sin((mid[1] + 0.6 * mid[0]) * (4 / H) + ph) * 0.5 + 0.5 * red, own = h1(id * 3.7 + ph), hollow = k >= 6 ? r_(R, 0.12, 0.4) : 0.1;
      // each break is a shallow shell: it gives the sky back in one part of it and is black in another; its edge is thin, and light comes through
      const col = (v: V3, nn: V3, edge: number): V3 => { const shine = 0.75 * smooth(0.45, 0.95, dot(nn, SKY1)) + 0.5 * smooth(0.5, 0.95, dot(nn, SKY2)) + 0.14 * own, base = mix(ramp(GLASS, 0.1 + 0.55 * own + 0.25 * Math.max(0, nn[1])), ramp(RUST, own), 0.75 * smooth(0.6, 0.85, band)); return tone(mix(mix(base, SHEEN, clamp(shine)), FROST, edge), v[1] + c[1] < 0.2 ? 0.8 : 1); };
      const put = (v: V3, nn: V3, edge: number) => m.v(add(c, v), col(v, nn, edge), nn, 0, clamp(0.55 + (v[1] + c[1]) / (0.5 * H), 0.55, 1));
      const bow = (v: V3) => norm(along(p.n, norm(add(sub(mid, v), mul(p.n, 1e-4))), hollow)), N = poly.length;
      if (!D) { const ids = poly.map((v) => put(v, bow(v), 0.06)); for (let g = 1; g + 1 < N; g++) m.tri(ids[0], ids[g], ids[g + 1]); return; }
      const rim = Math.min(0.3, (0.028 * H) / wide), inner = poly.map((v) => mix(v, mid, rim)), I = inner.map((v) => put(v, bow(v), 0)), M = put(along(mid, p.n, -0.05 * hollow * wide), p.n, 0);
      poly.forEach((v, g) => { const g1 = (g + 1) % N, w = poly[g1], e = norm(add(p.n, mul(norm(sub(mix(v, w, 0.5), mid)), 0.8))), l = 0.3 + 0.45 * Math.max(0, dot(e, SKY1)), a0 = put(v, e, l), b0 = put(w, e, l); m.quad(a0, b0, I[g1], I[g]); m.tri(I[g], I[g1], M); });
    });
  }
  if (D) for (let i = 0; i < [0, 9, 26][D]; i++) { const a = R() * TAU, d = H * r_(R, 0.55, 1.15), s = H * r_(R, 0.02, 0.075); chunk(m, [Math.cos(a) * d, s * 0.3, Math.sin(a) * d], [s * 1.5, s, s], i * 3.3 + ph, h1(i + ph) < red * 0.5 ? RUST[1] : GLASS[2], D === 1); }
  return [m.done()];
};

// ------------------------------------------------------------ the vent

const SULPHUR = colours("#a98f35", "#d9c04a", "#efe08a");
export const ventSteam = (seed: number, P: Params = {}): V3[] => { const V = ventPlan(seed, P); return V.map((v) => [v.c[0], v.h, v.c[2]]); };
const ventPlan = (seed: number, P: Params) => { const R = rng(Math.floor(seed) * 2411 + 3), h = num(P.h, r_(R, 0.6, 2.4)), n = 1 + Math.floor(R() * 3); return Array.from({ length: n }, (_, i) => { const k = i ? r_(R, 0.25, 0.65) : 1, a = R() * TAU, d = i ? h * r_(R, 1.1, 1.9) : 0; return { c: [Math.cos(a) * d, 0, Math.sin(a) * d] as V3, h: h * k, r: h * k * r_(R, 0.85, 1.35), id: i * 7 + R() * 5 }; }); };
/** Where the ground breathes: a chimney or three of grey crust, yellow about the mouth. */
const firevent: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, V = ventPlan(seed, P), H = V[0].h, ph = seed * 2.9;
  for (const v of V) {
    const bend = (y: number): V3 => [0.2 * v.h * Math.sin(y / v.h + v.id) * (y / v.h), 0, 0.16 * v.h * Math.sin(1.3 * (y / v.h) + v.id * 2)], prof = (t: number): [number, number] => (t < 0.8 ? [lerp(v.r, 0.24 * v.h, (t / 0.8) ** 0.55), lerp(-0.35 * v.h, v.h, (t / 0.8) ** 0.95)] : [lerp(0.24, 0.1, (t - 0.8) / 0.2) * v.h, v.h * lerp(1, 0.55, ((t - 0.8) / 0.2) ** 1.4)]);
    sheet(Y.m, steps(0, TAU, [8, 14, 30][D]), steps(0, 1, [5, 9, 18][D]), (a, t0) => { const t = clamp(t0), [r, y] = prof(t), q = r * (1 + 0.14 * Math.sin(3 * a + v.id) + 0.09 * Math.sin(5 * a + t * 4 + v.id) + (D ? 0.07 * Math.sin(11 * a + t * 9) : 0)) * (1 + 0.05 * Math.sin(t * 21 + 2 * Math.sin(a * 2))), b = bend(Math.max(0, y)); return [v.c[0] + b[0] + Math.cos(a) * q, y + 0.09 * v.h * Math.sin(2 * a + v.id) * smooth(0.5, 0.8, t), v.c[2] + b[2] + Math.sin(a) * q]; }, (a, t) => (t > 0.8 ? [-Math.cos(a), 0.6, -Math.sin(a)] : [Math.cos(a), 0.7, Math.sin(a)]), (p, a, t) => {
      const run = h1(Math.round(a * 6) * 3.3 + v.id), y = smooth(0.35 + 0.3 * run, 0.8, t); return tone(mix(ramp(DRY, 0.3 + 0.5 * h1(Math.round(a * 9) + Math.round(t * 14) * 3.1)), ramp(SULPHUR, 0.4 + 0.6 * run), 0.88 * y), mottle(p, 0.4 * H, ph) * (t > 0.84 ? 0.55 : 1)); }, { open: (p) => (p[1] < 0 ? 0.5 : 0.95) });
  }
  if (D) for (let i = 0; i < [0, 12, 34][D]; i++) { const a = h1(i * 1.7 + ph) * TAU, d = H * (0.9 + 1.5 * h1(i * 3.1 + ph)), s = H * (0.03 + 0.08 * h1(i * 5.3 + ph)); chunk(Y.m, [Math.cos(a) * d, s * 0.25, Math.sin(a) * d], [s * 1.4, s * 0.7, s], i + ph, mix(ramp(DRY, h1(i * 7.7)), SULPHUR[1], h1(i * 9.1 + ph) < 0.4 ? 0.7 : 0.1), D === 1); }
  return built(Y, [0, 0], 0.4);
};

// ------------------------------------------------------------ those who live by the warmth

const LAVA = colours("#2f2b2c", "#4a4443", "#6a625e"),
  TURF = colours("#4d5530", "#6e7540", "#969455"),
  EARTH = colours("#4b3a2c", "#6a5540"),
  PAINT = ["#8a3b2e", "#c08a3a", "#41616b", "#6b6f4c"].map(hex);
interface Room { z: number; w: number; h: number; d: number; x: number }
const warmPlan = (seed: number, P: Params) => { const R = rng(Math.floor(seed) * 4801 + 11), n = Math.round(num(P.rooms, 1 + Math.floor(R() * 4))), rooms: Room[] = []; let z = 0; for (let i = 0; i < n; i++) { const w = r_(R, 2.5, 3.9); if (i) z += w / 2 + 0.35; rooms.push({ z, w, h: w * r_(R, 0.46, 0.7), d: r_(R, 4, 7.5), x: r_(R, -0.9, 0.5) }); z += w / 2 + 0.35; } const mid = (rooms[0].z + rooms[n - 1].z) / 2; rooms.forEach((r) => (r.z -= mid)); return { rooms, R, hearth: rooms.reduce((a, b) => (b.d > a.d ? b : a)), wall: r_(R, 1.15, 1.5) }; };
/** Where its smoke rises. */
export const warmFlue = (seed: number, P: Params = {}): V3 => { const { hearth: q, wall } = warmPlan(seed, P); return [q.x - q.d * 0.45, wall + q.h * 0.92 + 0.45, q.z]; };
const warmhouse: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = warmPlan(seed, P), { rooms, R, wall } = S, ph = Y.ph, blocks: Block[] = [], lived = num(P.lived, 1) > 0.5, feet: V3[] = [];
  rooms.forEach((q, i) => {
    /** Its back and roof as one soft hill: `u` from the front back, `v` across from foot over the ridge to foot. */
    const roof = (u: number, v: number): V3 => { const s = Math.abs(v), end = 1 - 0.75 * smooth(0.7, 1, u) ** 2, flank = smooth(0.62, 1, s), y = s < 0.62 ? lerp(wall + q.h, wall * 0.98, (s / 0.62) ** 1.25) : lerp(wall * 0.98, -0.5, ((s - 0.62) / 0.38) ** 0.9), x = Math.sign(v) * (s < 0.62 ? (s / 0.62) * (q.w / 2 + 0.25) : q.w / 2 + 0.25 + 0.75 * flank); return [q.x + 0.22 - q.d * u, y * end + 0.09 * Math.sin(u * 7 + v * 3 + ph + i) * smooth(0, 0.2, 1 - s), q.z + x * (1 - 0.25 * smooth(0.75, 1, u))]; };
    const green = (p: V3, u: number, v: number): V3 => { const s = Math.abs(v), c = ramp(TURF, 0.42 + 0.35 * Math.sin(p[0] * 1.3 + p[2] * 1.9 + ph) * Math.sin(p[2] * 0.9 - p[0] * 0.6) + 0.28 * (h1(Math.round(u * 13) * 3.1 + Math.round(v * 11) * 7.7 + i) - 0.5)); return tone(mix(c, EARTH[1], s > 0.6 ? 0.3 : 0), mottle(p, 0.9, ph)); };
    sheet(Y.m, steps(0, 1, [4, 9, 20][D]), [-1, -0.82, -0.62, -0.45, -0.25, 0, 0.25, 0.45, 0.62, 0.82, 1].filter((_, k) => D || k % 2 === 0 || k === 5), roof, (_u, v) => [0.1, 1 - 0.6 * Math.abs(v), v], green, { flat: D < 2 });
    // the cut edge of the turf over the front, thick, brown under its grass
    const vs = steps(-0.68, 0.68, [4, 8, 18][D]); for (let k = 0; k + 1 < vs.length; k++) { const [a, b] = [roof(0, vs[k]), roof(0, vs[k + 1])], t = 0.2 + 0.05 * h1(k + i * 5); quad(Y.m, [a, b, add(b, [0, -t, 0]), add(a, [0, -t, 0])], [1, 0, 0], [TURF[1], TURF[1], EARTH[0], EARTH[0]], 0.9); }
    // the ends of the turf walls, laid in slabs
    for (const s of [-1, 1]) { const vv = [0.56, 0.62, 0.74, 0.87, 1].map((v) => v * s); for (let k = 0; k < 4; k++) { const [a, b] = [roof(0, vv[k]), roof(0, vv[k + 1])], n = [1, 4, 8][D], lay = (p: V3, t: number): V3 => [p[0] - 0.02, lerp(p[1], -0.5, t), p[2]]; for (let j = 0; j < n; j++) quad(Y.m, [lay(a, j / n), lay(b, j / n), lay(b, (j + 1) / n), lay(a, (j + 1) / n)], [1, 0, 0], tone(j % 2 ? TURF[0] : EARTH[1], 0.85 + 0.25 * h1(j * 3 + k + i)), 0.8); } }
    if (D) for (let k = 0, m = [0, 60, 230][D]; k < m; k++) { const u = R() ** 1.2 * 0.92, v = r_(R, -0.72, 0.72), b = roof(u, v), l = r_(R, 0.1, 0.27); dab(Y.leaf, b, along(b, norm([r_(R, -0.3, 0.5), 1, r_(R, -0.4, 0.4) + v * 0.5]), l), [0, 0, 1], D === 2 ? 0.06 : 0.13, norm([0.1, 1, v * 0.6]), TURF[0], ramp(TURF, 0.3 + 0.7 * R()), 0.25, 0.8); }
    // the front: lava stone to the eaves, boards in the gable; a door in one, a window or nothing in the others
    const x = q.x, door = i === Math.floor(h1(ph * 3) * rooms.length), dw = door ? 0.46 : -1, dh = Math.min(wall + 0.55, 1.75), half = q.w / 2 + 0.05, top = (z: number) => roof(0, (z / (q.w / 2 + 0.25)) * 0.62)[1] - 0.1;
    quad(Y.m, [[x - 0.1, -0.4, q.z - half], [x - 0.1, -0.4, q.z + half], [x - 0.1, wall, q.z + half], [x - 0.1, wall, q.z - half]], [1, 0, 0], tone(LAVA[0], 0.7), 0.5);
    if (D) for (let y = -0.2, j = 0; y < wall - 0.05; j++) { const h = r_(R, 0.2, 0.34) * (D === 2 ? 1 : 1.5); let z = -half; while (z < half - 0.1) { const l = Math.min(half - z, r_(R, 0.3, 0.68) * (D === 2 ? 1 : 1.5)), c = z + l / 2; if (Math.abs(c) > dw + 0.1 || !door) blocks.push(block(R, [x - 0.05, y + h / 2, q.z + c], [0.22, h * 0.54, l * 0.53], frame(0, r_(R, 0, 0.05), R() * TAU), { skew: 0.12, corners: 3, bite: 0.85, worn: 0.2, tint: R() })); z += l; } y += h * 0.96; }
    const bw = [0.7, 0.34, 0.2][D]; for (let z = -half + bw / 2; z < half; z += bw) { const t = top(z), y0 = door && Math.abs(z) < dw + 0.08 ? dh + 0.08 : wall - 0.04; if (t > y0 + 0.05) timber(Y, [x + 0.02, y0, q.z + z], [x + 0.02, t, q.z + z], bw * 0.95, 0.05, tone(mix(ramp(WOOD, 0.25 + 0.6 * h1(z * 7 + i)), PAINT[Math.floor(h1(ph + i * 1.7) * 4)], lived ? 0.55 : 0.2), 0.94 + 0.12 * h1(z * 11 + i)), [1, 0, 0]); }
    if (door) {
      quad(Y.m, [[x - 0.02, -0.1, q.z - dw], [x - 0.02, -0.1, q.z + dw], [x - 0.02, dh, q.z + dw], [x - 0.02, dh, q.z - dw]], [1, 0, 0], tone(EARTH[0], 0.42), 0.35);
      for (const s of [-1, 1]) timber(Y, [x + 0.08, -0.2, q.z + s * (dw + 0.05)], [x + 0.08, dh + 0.06, q.z + s * (dw + 0.05)], 0.14, 0.14, WOOD[1], [1, 0, 0]); timber(Y, [x + 0.08, dh + 0.1, q.z - dw - 0.25], [x + 0.08, dh + 0.1, q.z + dw + 0.25], 0.2, 0.16, WOOD[2]);
      if (lived) { const a = 0.5 + 0.7 * h1(ph * 5), e: V3 = [x + 0.12 + Math.sin(a) * 2 * dw, 0, q.z - dw + Math.cos(a) * 2 * dw * 1]; for (let k = 0, m = [1, 3, 5][D]; k < m; k++) { const [t0, t1] = [k / m, (k + 1) / m], g: V3 = [x + 0.12, 0, q.z - dw], P1 = (t: number, y: number): V3 => add(mix(g, e, t), [0, y, 0]); quad(Y.m, [P1(t0, 0.03), P1(t1, 0.03), P1(t1, dh - 0.04), P1(t0, dh - 0.04)], [Math.cos(a), 0, -Math.sin(a)], tone(PAINT[Math.floor(h1(ph) * 4)], 0.86 + 0.2 * h1(k)), 0.85), quad(Y.m, [P1(t0, 0.03), P1(t1, 0.03), P1(t1, dh - 0.04), P1(t0, dh - 0.04)].map((p) => add(p, [-0.05 * Math.cos(a), 0, 0.05 * Math.sin(a)])) as V3[], [-Math.cos(a), 0, Math.sin(a)], tone(WOOD[0], 0.8), 0.6); } }
    } else if (h1(i * 5.3 + ph) < 0.7) { const y = wall + 0.26 * q.h, s = 0.21; (Y.lit > 0.02 ? Y.glow : Y.m) && quad(Y.lit > 0.02 ? Y.glow : Y.m, [[x + 0.07, y - s, q.z - s], [x + 0.07, y - s, q.z + s], [x + 0.07, y + s, q.z + s], [x + 0.07, y + s, q.z - s]], [1, 0, 0], Y.lit > 0.02 ? mix(hex("#7a4a26"), hex("#ffc46a"), Y.lit) : hex("#232a30"), 0.7); if (D) for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b], k) => (k < 2 ? [[a * s, -s], [a * s, s]] : [[-s, b * s * (k === 2 ? 1 : 1)], [s, b * s]]))) timber(Y, [x + 0.09, y + a[1], q.z + a[0]], [x + 0.09, y + b[1], q.z + b[0]], 0.07, 0.05, WOOD[2], [1, 0, 0]); }
    feet.push([x + 0.35, 0, q.z - half], [x + 0.35, 0, q.z + half], [x - q.d * 0.5, 0, q.z + half + 0.9]);
  });
  if (blocks.length) for (const b of blocks) b.tint = b.tint ?? 0.5;
  if (D) lava(Y, blocks);
  // the smoke hole, a collar of boards
  const f = warmFlue(seed, P); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, u = azel(a, 0), t: V3 = [-u[2], 0, u[0]]; quad(Y.m, [[-1, -0.7], [1, -0.7], [1, 0.05], [-1, 0.05]].map(([s, y]) => along(add(f, [0, y, 0]), u, 0.27, t, s * 0.27)) as V3[], u, tone(WOOD[1], 0.9 + 0.1 * i), 0.9); } quad(Y.m, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]): V3 => add(f, [a * 0.27, -0.05, b * 0.27])), UP, tone(EARTH[0], 0.35), 0.3);
  // before the door: a ring of stones over a warm place in the ground, a pot in it on three poles; a rack of what dries in the steam
  if (lived) {
    const c: V3 = [2.3 + R(), 0, r_(R, -1.6, 1.6)], n = [5, 9, 13][D]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; chunk(Y.m, along(add(c, [0, 0.12, 0]), azel(a, 0), 0.62), [0.2, 0.22, 0.17], i * 2.7 + ph, ramp(LAVA, h1(i * 3.1)), D < 2); }
    quad(Y.m, Array.from({ length: 8 }, (_, i): V3 => along(add(c, [0, 0.08, 0]), azel((i / 8) * TAU, 0), 0.58)), UP, mix(SULPHUR[0], DRY[0], 0.5), 0.8);
    const tip = add(c, [0, 1.75, 0]); for (let i = 0; i < 3; i++) stick(Y, along(c, azel(i * 2.09 + 0.4, 0), 0.95), along(tip, azel(i * 2.09 + 0.4, 0), -0.12), 0.035, 0.028, WOOD[1]);
    stick(Y, tip, add(c, [0, 0.88, 0]), 0.012, 0.012, LAVA[0], { sides: 3 }); sheet(Y.m, steps(0, TAU, [6, 9, 14][D]), steps(0, 1, [2, 3, 6][D]), (a, t) => { const r = 0.3 * Math.sin(Math.PI * (0.12 + 0.62 * t)); return add(c, [Math.cos(a) * r, 0.42 + 0.44 * t, Math.sin(a) * r]); }, (a) => [Math.cos(a), 0, Math.sin(a)], () => LAVA[0]);
    const k: V3 = [c[0] - 0.4, 0, c[2] + (c[2] > 0 ? -2.6 : 2.6)], w = 0.95; for (const s of [-1, 1]) for (const o of [-0.35, 0.35]) stick(Y, add(k, [o, -0.2, s * w]), add(k, [0, 1.5, s * w]), 0.04, 0.035, WOOD[1]); for (const [y, r] of [[1.46, 0.035], [0.95, 0.03]]) stick(Y, add(k, [0, y, -w - 0.12]), add(k, [0, y, w + 0.12]), r, r, WOOD[2]);
    if (D) for (let i = 0; i < 9; i++) { const y = i % 2 ? 1.44 : 0.93, z = lerp(-w * 0.85, w * 0.85, (i + 0.5) / 9), l = 0.26 + 0.14 * h1(i * 3.3 + ph); dab(Y.m, add(k, [0.03, y, z]), add(k, [0.03, y - l, z]), [0, 0, 1], 0.1, [1, 0.1, 0], ramp(colours("#7a6654", "#97816a", "#b09c80"), h1(i * 5.1)), hex("#5a4a3e")), dab(Y.m, add(k, [-0.0, y - l, z]), add(k, [-0.0, y, z]), [0, 0, 1], 0.13, [-1, 0.1, 0], hex("#5a4a3e"), hex("#7a6654")); }
  }
  tufts(Y, feet, 0.4);
  return built(Y, [0, 0], 1.2);
};
/** The lava stones of a front: black to brown, no two the same. */
function lava(Y: Yard, blocks: Block[]) {
  const at = Y.m.col.length; stones(Y, blocks, 1.6, false);
  for (let i = at; i < Y.m.col.length; i += 3) { const l = (Y.m.col[i] + Y.m.col[i + 1] + Y.m.col[i + 2]) / 3, c = ramp(LAVA, clamp((l - 0.25) * 2.6)); for (let e = 0; e < 3; e++) Y.m.col[i + e] = c[e]; }
}

export const FIRE_BUDGET: Record<string, number[]> = { springs: [8200, 27500, 71000], burnttree: [220, 700, 1900], glassrock: [230, 1500, 2300], firevent: [240, 860, 3700], warmhouse: [700, 4300, 20000] };
export const FIRE: Record<string, Model> = { springs, burnttree, glassrock, firevent, warmhouse };
