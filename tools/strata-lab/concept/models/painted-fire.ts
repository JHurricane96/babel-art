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
  DRY = colours("#8f887c", "#aca496", "#c4bcad"),
  STAIN = ["#c9974c", "#b8672f", "#d9b468", "#8a5a34", "#9d8f4e"].map(hex),
  // hot and deep where it rises, milky on its way down, brown with what grows in it where it has cooled
  DEEP = [hex("#17506f"), hex("#2f8f9c"), hex("#68b3a6"), hex("#7fae92")],
  SHOAL = [hex("#5fb9bb"), hex("#a3d3c9"), hex("#c3d6bd"), hex("#cdb27a")],
  part = (cs: V3[], t: number) => ramp(cs, clamp(t));
interface Basin { c: V3; a: number; /** Half as far across, and half as far out. */ w: number; q: number; deep: number; k: number; dry: boolean; id: number }
/** The measures of one: how many steps and how high each, how far round and how far out they go, how much has run dry, lived by or not. */
export function springPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 7919 + 31), n = Math.round(num(P.steps, 5 + Math.floor(R() * 5))), drop = num(P.drop, r_(R, 0.55, 1.0)), H = drop * (n - 0.45), out = num(P.out, r_(R, 1.7, 2.1) + 0.75 * (drop - 0.55)), top = r_(R, 2.6, 4.8), half = num(P.round, r_(R, 1.15, 2.7)), side = num(P.side, r_(R, -0.5, 0.5)),
    age = num(P.age, R() ** 1.5 * 0.42), lived = num(P.lived, R() < 0.45 ? 1 : 0) > 0.5, ph = R() * 9, long = r_(R, 1, 1.5), basins: Basin[] = [];
  /** How far out a step goes toward `a`, in shares: long tongues here, short ones there, and close and steep behind. */
  const far = (a: number) => { const d = Math.abs(Math.atan2(Math.sin(a - side), Math.cos(a - side))), c = 1 + 0.24 * Math.sin(2 * a + ph) + 0.16 * Math.sin(3 * a + ph * 2.3) + 0.09 * Math.sin(7 * a + ph); return lerp(c, 0.5, smooth(half - 0.25, half + 0.5, d)); };
  const at = (a: number, lev: number): number => (top + out * lev * far(a)) * (1 + 0.1 * (long - 1) * Math.cos(2 * a + ph)), height = (lev: number) => H - drop * lev;
  basins.push({ c: [0, H + 0.22 * drop, 0], a: side, w: top * r_(R, 0.9, 1.15), q: top * r_(R, 0.85, 1.05), deep: 1.7 * drop, k: 0, dry: false, id: 1 });
  for (let k = 1; k < n; k++) {
    let a = side - half + 0.1 * R();
    while (a < side + half) {
      const r = at(a, k), w = Math.min(0.62 * r, (R() < 0.3 ? r_(R, 1.3, 2.1) : r_(R, 0.6, 1.2)) * out), step = (1.5 * w) / r;
      a += step / 2;
      // (some steps have a gap, where the wall above goes down two at once)
      if (R() < 0.94) basins.push({ c: [Math.cos(a) * (r - 0.1 * out), height(k + r_(R, -0.24, 0.24)), Math.sin(a) * (r - 0.1 * out)], a, w, q: out * Math.max(0.5, far(a)) * r_(R, 0.75, 1.3), deep: drop * (k === n - 1 ? 1.05 : 1.5), k, dry: h1(Math.floor((a + ph) * 1.3) * 7.7 + ph) < age && Math.abs(a - side) > 0.25, id: k * 31 + basins.length });
      a += step / 2;
    }
  }
  return { n, drop, H, out, top, half, side, age, lived, ph, basins, far, at, height };
}
/** Where steam rises from a `springs`, in its own frame, strongest first. */
export const springSteam = (seed: number, P: Params = {}): V3[] => { const S = springPlan(seed, P); return S.basins.filter((b, i) => !i || (!b.dry && b.k < 4 && h1(b.id * 3.3) < 0.3)).slice(0, 7).map((b) => add(b.c, [0, 0.1, 0])); };
/** How far a `springs` reaches from its middle, and how high it is. */
export const springFoot = (seed: number, P: Params = {}) => { const S = springPlan(seed, P); return { r: Math.max(...S.basins.map((b) => Math.hypot(b.c[0], b.c[2]) + Math.max(b.w, b.q))) + 2, h: S.H }; };

const springs: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = springPlan(seed, P), { ph, drop, n } = S;
  // what it all lies on: the crust of older steps, gone grey, seen behind and between
  const lv = [0.9, 0.5, 0.25][D], na = [16, 34, 64][D], rim = S.n + 0.9;
  sheet(Y.m, steps(0, TAU, na), steps(-0.6, rim, Math.round((rim + 0.6) / lv)), (a, lev) => {
    const r = Math.max(0.4, S.at(a, lev)), l = lev + 0.16 * Math.sin(a * 5 + ph) + 0.1 * Math.sin(a * 11 + lev), f = l - Math.floor(l), y = S.height(Math.floor(l) + smooth(0.35, 0.95, f)) - 1.02 * drop + 0.14 * drop * Math.sin(a * 9 + lev * 3 + ph);
    return [Math.cos(a) * r, lev > n + 0.2 ? Math.min(y, -0.5) : y, Math.sin(a) * r];
  }, (a) => norm([Math.cos(a), 0.8, Math.sin(a)]), (p, a, lev) => {
    const run = h1(Math.round(a * 17) * 3.1 + ph), c = ramp(DRY, 0.45 + 0.4 * Math.sin(a * 7 + lev * 2.2 + ph) * Math.sin(a * 3 - lev) + 0.25 * (run - 0.5));
    return tone(mix(c, STAIN[Math.floor(run * 5)], run > 0.66 ? 0.32 : 0.06), mottle(p, 1.3, ph) * lerp(0.86, 1.04, clamp(lev - Math.floor(lev))));
  }, { flat: D < 2 });
  const falls: Sheet[] = []; for (const b of S.basins) basin(Y, b, S, falls);

  // the crust it has laid over the ground round it: thin, pale, lobed at its edge, warm brown where water still creeps over it
  const E = yard(seed, P), nb = [20, 48, 110][D], shore = (a: number) => S.at(a, n - 0.4), lobes = (a: number) => (3.2 + 0.9 * S.out) * (0.75 + 0.3 * Math.sin(a * 3 + ph * 3) + 0.22 * Math.sin(a * 7 + ph) + 0.14 * Math.sin(a * 13 + ph * 2)) * lerp(1, 0.55, smooth(S.half, S.half + 0.6, Math.abs(Math.atan2(Math.sin(a - S.side), Math.cos(a - S.side)))));
  sheet(E.m, steps(0, TAU, nb), [-1, 0, 0.3, 0.6, 0.85, 1, 1.12], (a, t) => { const r = t < 0 ? 0.45 * shore(a) : shore(a) + lobes(a) * t; return [Math.cos(a) * r, t > 1 ? -1.2 : 0.3 * (1 - Math.max(0, t)) ** 1.3 + 0.07 + 0.05 * Math.sin(a * 21 + t * 9) * (1 - t), Math.sin(a) * r]; }, () => UP, (p, a, t) => { const wet = smooth(0.35, 0.85, 0.5 + 0.5 * Math.sin(a * 5 + ph * 2 + 0.8 * Math.sin(a * 11)) * Math.cos(a * 2 + ph)) * smooth(1, 0.5, t), c = mix(ramp(SINTER, 0.75 - 0.5 * t), DRY[0], 0.55 * smooth(0.6, 1, t)); return tone(mix(c, STAIN[Math.floor(h1(Math.floor(a * 3) + ph) * 3)], 0.75 * wet), mottle(p, 1.6, ph)); });
  // trees the crust has killed and bleached: they stood here before the water came this way
  const R = rng(Math.floor(seed) * 97 + 5), dead = [2, 3, 5][D] + Math.floor(R() * 3);
  for (let i = 0; i < dead; i++) {
    const b = S.basins[1 + Math.floor(R() * (S.basins.length - 1))], a = b.a + r_(R, -0.4, 0.4) / Math.max(1, b.k), r = Math.hypot(b.c[0], b.c[2]) + r_(R, -0.3, 0.5) * b.q; if (b.k < 2) continue;
    snagged(Y, [Math.cos(a) * r, b.c[1] - 0.5, Math.sin(a) * r], r_(R, 2.2, 5.5), i * 3.1 + ph);
  }
  if (S.lived) bathing(Y, S);
  return [...built(Y, [0, 0], 2.5), ...built(E, [0, 0], 0), ...(falls.length ? [running(falls)] : [])];
};
/** One basin: its water, its pale lip, and the wall it has let down itself, fluted, streaked where it runs over. */
function basin(Y: Yard, b: Basin, S: ReturnType<typeof springPlan>, falls: Sheet[]) {
  const D = Y.detail, m = Y.m, e = (k: number) => h1(b.id * 2.7 + k * 3.9 + S.ph), size = Math.sqrt(b.w * b.q), N = Math.max([6, 11, 18][D], Math.round((TAU * size) / ([2.4, 1.15, 0.5][D] * Math.max(1, Math.sqrt(S.basins.length / 34))))), O = azel(b.a, 0), T: V3 = [-O[2], 0, O[0]], heat = (0.85 * b.k) / Math.max(1, S.n - 1) + 0.12 * (e(1) - 0.5);
  /** Its outline: bellied outward, with small bays. */
  const r = (t: number) => 1 + 0.07 * Math.sin(3 * t + 9 * e(2)) + 0.055 * Math.sin(5 * t + 9 * e(3)) + 0.045 * Math.abs(Math.sin((4 + Math.round(size)) * 0.5 * t + 9 * e(4))), P = (t: number, k: number, y: number, more = 0): V3 => along([b.c[0], y - 0.105 * Math.cos(t) * b.q * r(t) * k, b.c[2]], O, Math.cos(t) * (b.q * r(t) * k + more), T, Math.sin(t) * (b.w * r(t) * k + more)), way = (t: number): V3 => norm(along([0, 0, 0], O, Math.cos(t) / b.q, T, Math.sin(t) / b.w));
  const lip = Math.min(0.12, 0.03 * size + 0.035), y = b.c[1], wet = b.dry ? 0 : 1, i0 = b.dry ? DRY : SINTER, t = (i: number) => (i / N) * TAU,
    flute = (i: number) => h1(((i % N) + N) % N * 1.9 + b.id), runs = (i: number) => (wet ? smooth(0.25, 0.7, 0.5 + 0.5 * Math.sin(t(i) * 2 + 7 * e(5))) : 0.12);
  // the wall: a round lip, then a skirt that spreads into the step below, hanging in folds
  const prof: [number, number][] = [[[0, 0.02], [0.4, 0.26], [1, 1.0]], [[0, 0.0], [0.1, 0.07], [0.5, 0.36], [1, 1.0]], [[0, 0.0], [0.06, 0.05], [0.2, 0.13], [0.45, 0.32], [0.72, 0.62], [1, 1.05]]][D] as [number, number][];
  const rings = prof.map(([d, o], j) => Array.from({ length: N }, (_, i) => { const f = flute(i), fold = (i % 2 ? 1 : -1) * [0, 0.02, 0.03][D] * smooth(0, 0.3, d) * size + 0.05 * (f - 0.5) * size * d; return P(t(i), 1, y - d * b.deep * (0.92 + 0.16 * f), o * Math.min(1.15, 0.75 * size) + fold); }));
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) {
    const q = (i + 1) % N, col = (k: number, d: number, p: V3): V3 => {
      const f = flute(k), s = STAIN[Math.floor(h1((k % N) * 0.37 + b.id * 1.7) * STAIN.length)], c = ramp(i0, 0.55 + 0.45 * (f - 0.5) + 0.25 * (1 - d));
      return tone(mix(c, s, runs(k) * lerp(0.45, 1, smooth(0.02, 0.4, d)) * (0.55 + 0.45 * f)), mottle(p, 0.8, S.ph) * lerp(1.02, 0.82, d));
    }, d0 = prof[j][0], d1 = prof[j + 1][0], up = j ? 0.12 : 0.7, ps = [rings[j][i], rings[j][q], rings[j + 1][q], rings[j + 1][i]], ks = [i, i + 1, i + 1, i], ds = [d0, d0, d1, d1];
    const id = ps.map((p, v) => { const w = way(t(ks[v])), side = (D && ds[v] > 0.02 ? (ks[v] % 2 ? 1 : -1) * 0.0 : 0) + (flute(ks[v] + 1) - flute(ks[v] - 1)) * 0.5, l: V3 = [-w[2], 0, w[0]]; return m.v(p, col(ks[v], ds[v], p), norm(along(w, UP, up * (1 - ds[v]) - 0.05, l, side)), 0, lerp(0.98, 0.55, ds[v])); });
    m.quad(id[0], id[1], id[2], id[3]);
  }
  // where it runs over: a thin warm sheet down the wall, to the step below, in one or two places
  if (wet && D && b.k < S.n - 1) for (let g = 0; g < (b.w > 2 ? 2 : 1); g++) {
    let best = 0, at = 0; for (let k = -12; k <= 12; k++) { const a = k * 0.1 + (g ? 0.6 : 0) * (e(6) < 0.5 ? 1 : -1), v = smooth(0.25, 0.7, 0.5 + 0.5 * Math.sin(a * 2 + 7 * e(5))) + 0.3 * h1(k + b.id + g * 5) - 0.25 * Math.abs(a); if (v > best) (best = v), (at = a); }
    const wide = Math.min(b.w * 1.1, 0.6 + b.w * lerp(0.25, 0.75, e(8 + g))), cols = D === 2 ? 4 : 2, rows = D === 2 ? 7 : 3, fold = Math.min(1.15, 0.75 * size), o = (d: number) => { for (let j = 0; j + 1 < prof.length; j++) if (d <= prof[j + 1][0]) return lerp(prof[j][1], prof[j + 1][1], (d - prof[j][0]) / (prof[j + 1][0] - prof[j][0])); return prof[prof.length - 1][1]; };
    falls.push({ wide, to: [0.5, 0.7, 0], far: (q) => 0.04 + 0.25 * q, p: Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i): V3 => { const d = j ? ((j - 0.5) / (rows - 0.5)) * 0.92 : 0, a = at + ((i / cols - 0.5) * wide * (1 + 0.35 * d)) / b.w + 0.05 * Math.sin(d * 7 + b.id); return P(a, j ? 1 : 0.95, j ? y + 0.03 - d * b.deep * 0.95 : y + lip * 0.5, (j ? o(d) * fold : 0) + 0.09); })) });
  }
  // the lip, wider and higher where it runs least; then what it holds
  const inner = 1 - lip * 1.5 / size, water = (k: number): V3 => { const c = mix(part(SHOAL, heat), part(DEEP, heat), smooth(1, 0.35, k)); return k > 0.93 ? mix(c, STAIN[Math.floor(e(7) * 3)], 0.35 * heat + 0.12) : c; };
  const crest = Array.from({ length: N }, (_, i) => P(t(i), 1 - 0.55 * (1 - inner), y + lip * (0.55 + 0.4 * flute(i + 3) - 0.35 * runs(i)))), foot = Array.from({ length: N }, (_, i) => P(t(i), inner, y - 0.25 * lip));
  for (let i = 0; i < N; i++) { const q = (i + 1) % N, c = (k: number) => tone(ramp(i0, 0.95 - 0.2 * flute(k)), 1.02), stain = mix(c(i), STAIN[0], 0.3 * wet), O1 = way(t(i)); if (D) quad(m, [rings[0][i], rings[0][q], crest[q], crest[i]], norm(along(UP, O1, 0.5)), [c(i), c(i + 1), c(i + 1), c(i)], 1), quad(m, [crest[i], crest[q], foot[q], foot[i]], norm(along(UP, O1, -0.6)), [c(i), c(i + 1), stain, stain], 0.92); else quad(m, [rings[0][i], rings[0][q], foot[q], foot[i]], UP, c(i), 1); }
  const inside = D === 2 ? [1, 0.86, 0.6, 0.3] : D ? [1, 0.75, 0.35] : [1, 0.5], bed = b.dry ? 0.35 * lip : 0, w = inside.map((k) => Array.from({ length: N }, (_, i) => { const p = P(t(i), inner * k, y - 0.25 * lip - bed * (1 - k)); return m.v(p, b.dry ? tone(ramp(DRY, 0.6 + 0.5 * (h1(i * 3.1 + k * 17 + b.id) - 0.5)), mottle(p, 0.7, S.ph)) : tone(water(k), 0.97 + 0.06 * Math.sin(p[0] * 1.7 + p[2] * 2.1)), UP, 0, 1); }));
  const mid = m.v([b.c[0], y - 0.25 * lip - bed, b.c[2]], b.dry ? DRY[1] : water(0), UP, 0, 1);
  for (let j = 0; j + 1 < w.length; j++) for (let i = 0; i < N; i++) m.quad(w[j][i], w[j][(i + 1) % N], w[j + 1][(i + 1) % N], w[j + 1][i]);
  for (let i = 0; i < N; i++) m.tri(w[w.length - 1][i], w[w.length - 1][(i + 1) % N], mid);
}
/** A bleached trunk that has stood dead for long: bent a little, a few arms broken off. */
function snagged(Y: Yard, c: V3, H: number, id: number) {
  const D = Y.detail, a = h1(id) * TAU, L = azel(a, 0), bend = 0.05 + 0.12 * h1(id * 3), n = [2, 4, 8][D], at = (t: number): V3 => along(add(c, [0, H * t, 0]), L, H * bend * t * t + 0.05 * H * Math.sin(t * 5 + id) * t), r = (t: number) => 0.026 * H * (1 - 0.72 * t) + 0.02, bone = colours("#8f8678", "#b7ae9e", "#d6cfc0");
  tube(Y.m, { p: steps(0, 1, n).map(at), r: steps(0, 1, n).map(r), w: steps(0, 0, n) }, [3, 5, 7][D], (i, k, p) => tone(ramp(bone, 0.5 + 0.5 * (h1(k * 3.7 + id) - 0.5)), mottle(p, 0.5, id) * (i ? 1 : 0.85)));
  if (D) for (let i = 0, k = 3 + Math.floor(4 * h1(id * 5)); i < k; i++) { const t = lerp(0.38, 0.94, (i + 0.6 * h1(i + id)) / k), w = azel(a + i * 2.4 + h1(i * 5 + id), 0.25 + 0.5 * h1(i * 7 + id)), l = H * (0.1 + 0.16 * h1(i * 9 + id)) * (1.2 - t), p = at(t), q = along(p, w, l), e = along(add(q, [0, 0.25 * l, 0]), w, 0.45 * l); stick(Y, p, q, r(t) * 0.6, r(t) * 0.42, bone[1]), stick(Y, q, e, r(t) * 0.42, 0.008, bone[2]); }
}
/** Where people come to bathe: a floor of planks at the edge of a low basin, a roof on four posts against the wind, a cloth or two hung to dry. */
function bathing(Y: Yard, S: ReturnType<typeof springPlan>) {
  const D = Y.detail, low = S.basins.filter((b) => b.k >= Math.max(1, S.n - 3) && !b.dry), b = low[Math.floor(h1(S.ph * 7) * low.length)] ?? S.basins[0], a = b.a + (h1(S.ph) < 0.5 ? 1 : -1) * 0.02, O = azel(a, 0), T: V3 = [-O[2], 0, O[0]], y = b.c[1] + 0.32, c: V3 = along([b.c[0], y, b.c[2]], O, b.q + 0.5), L = 3.2, W = 2.3, P = (l: number, o: number, h = 0): V3 => along(add(c, [0, h, 0]), T, l, O, o);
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
