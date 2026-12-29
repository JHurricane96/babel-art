// The great thing of a country, one for each time the road goes through it (docs/strata-lands-anew.md): what it is made of, what ground it wants, and where on the day's road it is seen best. The seven newer countries have theirs in their
// marks (marks.ts); these are for the older ones, whose land is another every day, so the place is looked for and not told. Nothing of it is fixed: measures, pieces, side and place come from the day's seed.
// Planned with the road (road.ts, `plots`), made as every mark is (sites.ts, `mark:wonder:...`).
import { hash2, smooth } from "../vista/common";
import { G, biomeAt, ground } from "../vista/land";
import { pointAt } from "../vista/journey";
import { REGIONS, regionOf } from "./regions";
import { MODELS } from "../concept/models";
import { LANDS } from "../concept/models/painted-lands";
import { planters, saltcrew } from "../concept/models/painted-crews";
import type { Params } from "../concept/models/types";
import { springFoot, springSteam } from "../concept/models/painted-fire";
import { stairFoot } from "../concept/models/painted-rice";
import { towerFoot } from "../concept/models/painted-salt";
import { cityFoot } from "../concept/models/painted-lostcity";
import { farmFoot } from "../concept/models/painted-hillfarm";
import { fallFoot, pondFoot } from "../concept/models/painted-maple";
import { highFoot } from "../concept/models/painted-high";
import { bridgeFoot, bridgePlan, pileFoot } from "../concept/models/painted-stonelands";

/** One piece of it: metres from its middle, `u` along the way it faces, `v` to the right of that; `turn`: radians from there. Each stands on the ground where it is; what finds none that is even enough (`up`, m under its `r`) or dry is left out, but the first, without which there is nothing. */
export interface Piece { model: string; seed: number; params?: Params; u: number; v: number; turn?: number; r: number; up?: number; size?: number; sink?: number; /** It may stand in water. */ wet?: boolean; /** Its foot is at the water's level, as that is so many metres on along its front; `deep`: and it is only there where the water is so deep (from, to). */ level?: number; deep?: [number, number]; /** How far it reaches, if more than `r` (a felled trunk, a row): so far it keeps from the way. */ long?: number; /** In how much detail near by (2 for the first, 1 for the others). */ fine?: number; /** It stands by its middle and not by the lowest of its ground. */ mid?: boolean }
/** One of them, made: how far all of it reaches (m), how high it is, its pieces; what smokes or steams (metres of its first piece, up from its ground); who is about and what they keep, as in sites.ts. */
export interface Made {
  r: number; tall: number; pieces: Piece[]; /** Its front edge, on which it stands at the water (m from its middle). */ front?: number; /** It has an opening so wide (m) along its front, large enough for the way itself to go through. */ through?: number; smoke?: [number, number, number][]; /** It is steam. */ steam?: boolean;
  folk?: { kind: string; u: number; v: number; turn: number }[]; flocks?: { group: [string, number, number][]; u: number; v: number; room: number }[];
}
export interface Wonder {
  name: string;
  /** How uneven its ground may be (m); how far from the road its edge is, from and to. */
  up: number; off: [number, number];
  /** level: as even as can be; slope: ground that rises away from the road; crest: higher than what is round it; shore: at the water's edge. */
  lie: "level" | "slope" | "crest" | "shore";
  /** At the shore: how high the ground behind it has to be at least, a share of its own height; and then its front is turned to us. */
  bank?: number;
  /** It may stand in shallow water. */
  wet?: boolean;
  /** Its front: to the road as one comes, or along it. */
  faces?: "way" | "along";
  /** Where trees stand close: a gap in them between it and the road. */
  glade?: boolean;
  make(R: (k: number) => number): Made;
}
type Rnd = (k: number) => number;
const some = (R: Rnd, k: number, a: number, b: number) => a + Math.floor((b - a + 0.999) * R(k));
/** So many things round it, each at an angle and as far from its middle as said; `from`, `to`: metres. */
const round = (R: Rnd, k0: number, n: number, from: number, to: number, piece: (k: number) => Omit<Piece, "u" | "v">): Piece[] => Array.from({ length: n }, (_, i) => { const a = 6.283 * R(k0 + 5 * i), d = from + (to - from) * R(k0 + 5 * i + 1); return { ...piece(k0 + 5 * i + 2), u: d * Math.cos(a), v: d * Math.sin(a) }; });
const any = (R: Rnd, k: number) => Math.floor(9000 * R(k));

/** By the country's name (regions.ts, `REGIONS`). More than one: another each time the country comes. */
export const WONDERS: Record<string, Wonder[]> = {
  "Fire land": [{ name: "springs", up: 5, off: [9, 90], lie: "level", make(R) {
    const seed = any(R, 1), foot = springFoot(seed), r = foot.r, lived = R(2) < 0.7;
    return { r, tall: foot.h + 5 /* (low itself: it is the steam over it that is seen from far) */, smoke: springSteam(seed), steam: true, pieces: [
      { model: "springs", seed, u: 0, v: 0, r, fine: 1, sink: -0.3 },
      ...round(R, 100, some(R, 3, 2, 4), r + 9, r + 34, (k) => ({ model: "firevent", seed: any(R, k), r: 3, up: 2.5, turn: 6.283 * R(k + 1) })),
      ...(lived ? round(R, 200, some(R, 4, 1, 3), r + 10, r + 40, (k) => ({ model: "warmhouse", seed: any(R, k), params: { lit: 0.8 }, r: 6, up: 1.8, turn: 1.2 * (R(k + 1) - 0.5) })) : []),
      ...round(R, 300, some(R, 5, 1, 3), r + 8, r + 45, (k) => ({ model: "glassrock", seed: any(R, k), r: 3.5, up: 2.5, turn: 6.283 * R(k + 1) })),
      ...round(R, 400, some(R, 6, 6, 14), r + 6, r + 60, (k) => ({ model: "burnttree", seed: any(R, k), r: 1, long: 7, up: 1.6, turn: 6.283 * R(k + 1), size: 0.85 + 0.4 * R(k + 2) })) ],
      folk: lived ? [{ kind: "folk-tea", u: r + 5, v: 4, turn: 0.4 }, { kind: "folk-sit", u: r + 6, v: 1.5, turn: 2.2 }] : [] };
  } }],
  "Rice terraces": [{ name: "lanternsteps", up: 7, off: [5, 60], lie: "slope", make(R) {
    const seed = any(R, 1), foot = stairFoot(seed), r = foot.r;
    return { r, tall: foot.h, pieces: [{ model: "lanternsteps", seed, params: { lit: 1 }, u: 0, v: 0, r }, ...round(R, 100, some(R, 3, 2, 5), r + 2, r + 14, (k) => ({ model: "stonelantern", seed: any(R, k), params: { lit: 1 }, r: 0.8, up: 0.7, turn: 6.283 * R(k + 1) }))] };
  } }],
  "Mirror flats": [{ name: "salttower", up: 2.5, off: [40, 190], lie: "level", wet: true, make(R) {
    const seed = any(R, 1), foot = towerFoot(seed), r = foot.r, busy = R(2) < 0.75, a = 6.283 * R(4), hu = 26 * Math.cos(a), hv = 26 * Math.sin(a);
    return { r: r + 4, tall: foot.h, pieces: [{ model: "salttower", seed, params: { lit: 1 }, u: 0, v: 0, r, wet: true },
      ...round(R, 100, busy ? some(R, 3, 4, 9) : 2, 0, 16, (k) => ({ model: "saltheaps", seed: any(R, k), r: 5, up: 1.2, wet: true, turn: 6.283 * R(k + 1), size: 0.6 + 0.5 * R(k + 2) })).map((q) => ({ ...q, u: q.u + hu, v: q.v + hv })),
      ...(busy ? round(R, 200, some(R, 5, 1, 3), 14, 24, (k) => ({ model: R(k + 3) < 0.5 ? "saltblocks" : "saltcart", seed: any(R, k), r: 3, up: 0.8, wet: true, turn: 6.283 * R(k + 1) })).map((q) => ({ ...q, u: q.u + hu, v: q.v + hv })) : [])],
      folk: busy ? saltcrew(any(R, 7), { n: 4 }, [{ u: hu, v: hv, r: 5 }, { u: hu + 9, v: hv + 4, r: 4 }]).map((h) => ({ kind: h.kind, u: h.u, v: h.v, turn: -h.turn })) : [] };
  } }],
  "High peaks": [{ name: "highhouse", up: 11, off: [22, 300], lie: "crest", make(R) {
    const seed = any(R, 1), foot = highFoot(seed), r = foot.r;
    return { r, tall: foot.h, pieces: [{ model: "highhouse", seed, params: { lit: 0.8 }, u: 0, v: 0, r, sink: 0.6 }, ...round(R, 100, some(R, 3, 2, 4), r + 3, r + 22, (k) => ({ model: "flagmast", seed: any(R, k), r: 2, long: 9, up: 2.4, turn: 6.283 * R(k + 1), mid: true }))] };
  } }],
  "Red rock towers": [{ name: "rockbridge", up: 6, off: [18, 130], lie: "level", make(R) {
    const seed = any(R, 1), foot = bridgeFoot(seed), r = foot.r;
    return { r, tall: foot.h, through: foot.clear > 12 && bridgePlan(seed).holes.length === 1 ? foot.clear : undefined, pieces: [{ model: "rockbridge", seed, u: 0, v: 0, r, fine: 1 }, ...round(R, 100, some(R, 3, 1, 3), r + 14, r + 60, (k) => ({ model: "hoodoo", seed: any(R, k), r: 4, up: 3, turn: 6.283 * R(k + 1) })), ...round(R, 200, some(R, 4, 2, 5), r + 5, r + 40, (k) => ({ model: "ledgejuniper", seed: any(R, k), r: 1.6, up: 2, turn: 6.283 * R(k + 1) }))] };
  } }],
  "Golden plains": [{ name: "boulderpile", up: 5, off: [26, 150], lie: "level", make(R) {
    const seed = any(R, 1), foot = pileFoot(seed), r = foot.r;
    return { r, tall: foot.h, pieces: [{ model: "boulderpile", seed, u: 0, v: 0, r }, ...round(R, 100, some(R, 3, 2, 5), r + 6, r + 42, (k) => ({ model: "boulderpile", seed: any(R, k), params: { n: 3, size: 1.6 }, fine: 0, r: 4, up: 2, turn: 6.283 * R(k + 1), size: 0.3 + 0.12 * R(k + 2) }))] };
  } }],
  // (a stream that comes down steps into the lake: its foot at the water's edge. A house of beavers in the shallows near by, and what they have gnawed)
  "Red maple lakes": [{ name: "fallsteps", up: 18, off: [6, 100], lie: "shore", bank: 0.1, glade: true, make(R) {
    const seed = any(R, 1), foot = fallFoot(seed), r = foot.r;
    return { r, tall: foot.h, front: foot.front, pieces: [{ model: "fallsteps", seed, u: 0, v: 0, r, wet: true, level: foot.front + 7 }, { model: "beaverlodge", seed: any(R, 2), u: foot.front + 14 + 14 * R(3), v: (R(4) < 0.5 ? -1 : 1) * (15 + 16 * R(5)), r: 6, up: 9, wet: true, level: 0, deep: [0.25, 2.6], turn: 6.283 * R(6) },
      ...round(R, 100, some(R, 7, 3, 6), r + 3, r + 24, (k) => ({ model: "gnawedtree", seed: any(R, k), r: 2, long: 9, up: 1.4, turn: 6.283 * R(k + 1) }))] };
  } }, { name: "beavers", up: 7, off: [5, 90], lie: "shore", bank: 0.12, glade: true, make(R) {
    // (a pond of their own making above the lake, with their house in it; and round about what they have been at)
    const seed = any(R, 1), foot = pondFoot(seed), r = foot.r;
    return { r, tall: foot.h, front: foot.front, pieces: [{ model: "beaverpond", seed, u: 0, v: 0, r, wet: true, level: foot.front + 7 },
      ...round(R, 100, some(R, 7, 6, 12), r + 2, r + 26, (k) => ({ model: "gnawedtree", seed: any(R, k), r: 2, long: 9, up: 1.4, turn: 6.283 * R(k + 1) }))] };
  } }],
  "Jungle towers": [{ name: "lostcity", up: 7, off: [10, 80], lie: "level", glade: true, make(R) {
    const seed = any(R, 1), foot = cityFoot(seed), r = foot.r;
    return { r, tall: foot.h, pieces: [{ model: "lostcity", seed, u: 0, v: 0, r, fine: 1, mid: true }] };
  } }],
  // (an old farm on the hill's top or shoulder; what it plants lies before it in two to four plots of one crop each, in rows along the slope)
  "Flower hills": [{ name: "hillfarm", up: 9, off: [16, 190], lie: "crest", make(R) {
    const seed = any(R, 1), foot = farmFoot(seed), r = foot.r, plots: Piece[] = [], n = some(R, 2, 2, 4), first = Math.floor(3 * R(3));
    for (let i = 0; i < n; i++) {
      const kind = (first + i) % 3, by = [1.5, 1.15, 2.4][kind], rows = kind === 2 ? 5 : 8, long = 4 + Math.floor(3 * R(10 + i)), a = (i - (n - 1) / 2) * 0.95 + 0.25 * (R(20 + i) - 0.5), D = r + 11 + 9 * R(30 + i) + 0.5 * rows * by, cu = D * Math.cos(a), cv = D * Math.sin(a), t = a + 0.3 * (R(40 + i) - 0.5), c = Math.cos(t), e = Math.sin(t);
      for (let j = 0; j < rows; j++) for (let k = 0; k < long; k++) { const u = (j - (rows - 1) / 2) * by, v = (k - (long - 1) / 2) * 4 + 1.3 * Math.sin(0.4 * j + i); if (k === Math.floor(long / 2) && R(50 + i) < 0.4) continue; plots.push({ model: "croprow", seed: any(R, 1000 + 97 * i + 13 * j + k), params: { kind }, u: cu + u * c - v * e, v: cv + u * e + v * c, turn: t, r: 0.6, long: 3, up: 1.4, mid: true }); }
      if (kind === 0) plots.push({ model: "skeps", seed: any(R, 60 + i), u: cu + (0.5 * rows * by + 2.2) * c, v: cv + (0.5 * rows * by + 2.2) * e, turn: t, r: 1.2, up: 0.8 });
    }
    return { r, tall: foot.h, smoke: [foot.flue as [number, number, number]], pieces: [{ model: "hillfarm", seed, params: { lit: 0.7 }, u: 0, v: 0, r }, ...plots] };
  } }],
};
const of = (seed: number) => (k: number) => hash2(seed, k, 887);
export const wonderOf = (name: string) => Object.values(WONDERS).flat().find((w) => w.name === name);
/** All there is to make of one, as its place in the world was told: `NAME:seed:azimuth:x:z`. */
export function wonderAt(told: string) {
  const [name, a, b, c, d] = told.split(":"), w = wonderOf(name), az = Number(b), x = Number(c), z = Number(d); if (!w) return undefined;
  const fx = Math.sin(az), fz = Math.cos(az), at = (u: number, v: number): [number, number] => [x + u * fx + v * fz, z + u * fz - v * fx];
  return { w, m: w.make(of(Number(a))), x, z, az, at };
}
/** How even the ground is round a place, how high, whether dry. */
function lies(x: number, z: number, r: number) { let lo = 1e9, hi = -1e9, dry = true; for (let k = 0; k < 9; k++) { const q = k ? r : 0, h = ground(x + Math.cos(k * 0.785) * q, z + Math.sin(k * 0.785) * q); if (G.level > h - 0.35) dry = false; lo = Math.min(lo, h), hi = Math.max(hi, h); } return { lo, hi, dry }; }
const wet = (x: number, z: number) => { const h = ground(x, z); return !G.lava && G.level - h > 0.3; };
export interface Found { s: number; as: string; x: number; z: number; r: number; /** What it was found worth. */ worth: number; name: string }
/** Where the day's stand. `free(x, z, r)`: nobody walks there and nothing else is there. `only`: these kinds alone, whether or not their models are there (to try the search by itself). */
export function wondersOn(R: { way: [number, number][]; at: number[] }, seed: number, free: (s: number, x: number, z: number, r: number) => boolean, all = WONDERS, have = (w: Wonder) => w.make(of(1)).pieces.every((p) => p.model in LANDS || p.model in MODELS)): Found[] {
  const end = R.at[R.at.length - 1], out: Found[] = [], runs: { name: string; from: number; to: number }[] = [], times: Record<string, number> = {};
  for (let s = 0; s < end; s += 60) { const [x, z] = pointAt(R.way, R.at, s), name = REGIONS[regionOf(biomeAt(x, z))]?.name ?? "", was = [...runs].reverse().find((q) => q.name === name && s - q.to < 260); if (was) was.to = s; else runs.push({ name, from: s, to: s }); }
  for (const q of runs) {
    const l = (all[q.name] ?? []).filter(have), long = q.to - q.from; if (!l.length || long < 700) continue;
    const n = long > 3600 && l.length > 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const k = (times[q.name] = (times[q.name] ?? -1) + 1), own = 1 + Math.floor(60000 * hash2(seed, 7 + k + 31 * Math.round(q.from / 60), 883)); let got: Found | undefined;
      // (what finds no seat gives way to the next: falls want a bank that rises, and there may be none)
      for (let t = 0; t < l.length && !got; t++) { const w = l[(Math.floor(l.length * hash2(seed, 3, 883)) + k + t) % l.length]; /* (never the same twice within one stretch) */ if (i && out.some((o) => o.name === w.name && o.s > q.from && o.s < q.to)) continue; got = place(R, w, q.from + long * (n > 1 ? (i ? 0.58 : 0.12) : 0.2), q.from + long * (n > 1 ? (i ? 0.92 : 0.42) : 0.88), own, (s, x, z, r) => free(s, x, z, r) && out.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 200)); }
      if (got) out.push(got);
    }
  }
  return out;
}
function place(R: { way: [number, number][]; at: number[] }, w: Wonder, from: number, to: number, seed: number, free: (s: number, x: number, z: number, r: number) => boolean): Found | undefined {
  const rnd = of(seed), m = w.make(rnd), { r, tall } = m; let best: Found | undefined;
  // (the way goes through it, wherever it lies straight enough for that; then nothing else is asked)
  if (m.through) for (let s = from; s < to; s += 20) {
    const [x, z] = pointAt(R.way, R.at, s), [ax, az] = pointAt(R.way, R.at, s - 14), [bx, bz] = pointAt(R.way, R.at, s + 14), l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l, g = lies(x, z, r * 0.8); if (!g.dry || g.hi - g.lo > w.up) continue;
    let off = 0, turn = 0; for (let q = -r - 10; q <= r + 10; q += 5) { const [px, pz] = pointAt(R.way, R.at, s + q); off = Math.max(off, Math.abs((px - x) * dz - (pz - z) * dx)); } for (let q = 30; q <= 210; q += 30) { const [px, pz] = pointAt(R.way, R.at, Math.max(0, s - q)); turn = Math.max(turn, Math.abs((px - x) * dz - (pz - z) * dx) / q); }
    if (off > 0.5 * m.through - 4.5 || !free(s, x, z, -1)) continue; const worth = 9 + 3 * (1 - Math.min(1, turn)) - (g.hi - g.lo) / w.up + 0.5 * rnd(Math.round(s)), face = Math.atan2(-dx, -dz);
    if (!best || worth > best.worth) best = { s: Math.round(s * 4) / 4, as: `mark:wonder:${w.name}:${seed}:${face.toFixed(3)}:${x.toFixed(2)}:${z.toFixed(2)}`, x, z, r, worth, name: w.name };
  }
  if (best) return best;
  // (what stands at the water: from each piece of dry land near the road the nearest water that is wide, and there its very edge; its front to the water, its back in ground that rises, and not turned away from us)
  if (w.lie === "shore") { for (let s = from; s < to; s += Math.max(18, (to - from) / 90)) {
    const [px, pz] = pointAt(R.way, R.at, s), [bx, bz] = pointAt(R.way, R.at, Math.max(0, s - 70));
    for (let a = 0; a < 16; a++) {
      const fx = Math.cos(a * 0.3927), fz = Math.sin(a * 0.3927);
      for (const start of [-w.off[1], -0.5 * w.off[1], 0]) {
        // (along a line that crosses the road's neighbourhood: from dry to wet)
        const side = [-fz, fx], j = Math.round(s) * 7 + a + start, across = (rnd(j) - 0.5) * 2 * w.off[1], ox = px + side[0] * across + fx * start, oz = pz + side[1] * across + fz * start; if (wet(ox, oz)) continue;
        let q = 0; while (q < 70 && !wet(ox + fx * q, oz + fz * q)) q += 5; if (q >= 70) continue; while (q > 0 && wet(ox + fx * (q - 0.5), oz + fz * (q - 0.5))) q -= 0.5;
        const ex = ox + fx * q, ez = oz + fz * q; if (![8, 16, 26].every((m2) => wet(ex + fx * m2, ez + fz * m2))) continue;
        const x = ex - fx * (m.front ?? r), z = ez - fz * (m.front ?? r); if (!free(s, x, z, r)) continue; ground(ex + fx * 8, ez + fz * 8); const level = G.level, g = lies(x, z, r * 0.7); if (g.hi - g.lo > w.up) continue;
        const rise = ground(x - fx * r, z - fz * r) - level, D = Math.hypot(x - bx, z - bz), toUs = ((bx - x) * fx + (bz - z) * fz) / D, ey = ground(bx, bz) + 3.2; if (rise < (w.bank ?? 0) * tall || toUs < (w.bank ? 0.3 : -0.1)) continue;
        let clear = true; for (let k = 0.12; k < 0.9 && clear; k += 0.1) if (ground(bx + (x - bx) * k, bz + (z - bz) * k) > ey + (level + 0.7 * tall - ey) * k) clear = false; if (!clear) continue;
        // (not from one point only: all the way we come toward it, how much of its front we have, how large, and whether it lies ahead of us or at our side)
        let seen = 0; for (const b of [30, 60, 90, 125, 160]) { if (s - b < 0) break; const [ex, ez] = pointAt(R.way, R.at, s - b), [nx, nz] = pointAt(R.way, R.at, s - b + 25), E = Math.hypot(x - ex, z - ez), t = Math.atan2(x - ex, z - ez) - Math.atan2(nx - ex, nz - ez), turn = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); seen += 0.2 * Math.max(w.bank ? 0 : 0.4, ((ex - x) * fx + (ez - z) * fz) / E) * Math.min(1.3, (3 * tall) / E) * (turn < 0.5 ? 1 : turn < 0.9 ? 0.6 : 0.15); }
        const worth = (0.4 + smooth(0, 0.9 * tall, rise)) * (0.05 + seen) * (0.9 + 0.2 * rnd(j + 5555));
        if (!best || worth > best.worth) best = { s: Math.round(s * 4) / 4, as: `mark:wonder:${w.name}:${seed}:${Math.atan2(fx, fz).toFixed(3)}:${x.toFixed(2)}:${z.toFixed(2)}`, x, z, r, worth, name: w.name };
      }
    }
  } return best; }
  for (let s = from; s < to; s += Math.max(24, (to - from) / 60)) {
    const [px, pz] = pointAt(R.way, R.at, s), [ax, az] = pointAt(R.way, R.at, s - 12), [bx, bz] = pointAt(R.way, R.at, s + 12), l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l;
    for (const side of [1, -1]) for (let k = 0; k < 5; k++) {
      const j = Math.round(s) * 11 + k * 2 + (side > 0 ? 1 : 0), off = r + w.off[0] + (w.off[1] - w.off[0]) * ((k + rnd(j)) / 5) ** 1.3, x = px + dz * side * off, z = pz - dx * side * off;
      if (!free(s, x, z, r)) continue;
      const g = lies(x, z, r * 0.8); if (!g.dry && !(w.wet && G.level - g.lo < 0.6)) continue; if (g.hi - g.lo > w.up) continue;
      // (its front: toward where one comes from, so that one walks into it; or the way the ground falls, for what lies on a slope)
      const back = pointAt(R.way, R.at, Math.max(0, s - 1.1 * off)), face = w.faces === "along" ? Math.atan2(dx, dz) : Math.atan2(back[0] - x, back[1] - z), fx = Math.sin(face), fz = Math.cos(face), h = ground(x, z);
      let suits = 1;
      if (w.lie === "level") suits = (1.3 - (g.hi - g.lo) / w.up) * (/* (best with its foot in the shallow water that doubles it) */ w.wet && !g.dry ? 1.7 : 1);
      else if (w.lie === "slope") { const rise = (ground(x - fx * r, z - fz * r) - ground(x + fx * r, z + fz * r)) / (2 * r); if (rise < 0.03) continue; suits = smooth(0.03, 0.16, rise) + 0.15; }
      else if (w.lie === "crest") { let mean = 0; for (let a = 0; a < 8; a++) mean += ground(x + 90 * Math.cos(a * 0.785), z + 90 * Math.sin(a * 0.785)) / 8; suits = 0.06 + smooth(-3, 24, h - mean); }
      // how long it is before us as we come, and how large. (First as if nothing stood between: what could not be better than the best so far even then is not looked at closer)
      const eyes: [x: number, z: number, D: number, w: number][] = []; let most = 0; const top = h + 0.62 * tall;
      for (let b = 30; b <= 420; b += 30) {
        if (s - b < 0) break; const [ex, ez] = pointAt(R.way, R.at, s - b), [nx, nz] = pointAt(R.way, R.at, s - b + 25), D = Math.hypot(x - ex, z - ez), a = Math.atan2(x - ex, z - ez) - Math.atan2(nx - ex, nz - ez), turn = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (turn > 0.75) continue;
        const v = Math.min(1, (2.2 * tall) / D) * (turn < 0.42 ? 1 : 0.55); eyes.push([ex, ez, D, v]), (most += v);
      }
      if (most <= 0.5 || (best && suits * (0.15 + most) * 1.12 <= best.worth)) continue;
      let seen = 0; for (const [ex, ez, , v] of eyes) { const ey = ground(ex, ez) + 3.2; let clear = true; for (let q = 0.12; q < 0.93 && clear; q += 0.09) if (ground(ex + (x - ex) * q, ez + (z - ez) * q) > ey + (top - ey) * q) clear = false; if (clear) seen += v; }
      const worth = suits * (0.15 + seen) * (0.88 + 0.24 * rnd(j + 7777));
      if (seen > 0.5 && (!best || worth > best.worth)) best = { s: Math.round(s * 4) / 4, as: `mark:wonder:${w.name}:${seed}:${face.toFixed(3)}:${x.toFixed(2)}:${z.toFixed(2)}`, x, z, r, worth, name: w.name };
    }
  }
  return best;
}

/** People at work in a row, where the land itself gives them their place: the planters in the flooded terraces of the rice, two or three rows of them in a stretch, on a terrace that is level and under a hand of water as far as they reach, near the road and to be
 * seen as one comes. Told as `mark:crew:planters:SEED:AZIMUTH:X:Z`. */
export function crewsOn(R: { way: [number, number][]; at: number[] }, seed: number, free: (s: number, x: number, z: number, r: number) => boolean): Found[] {
  const end = R.at[R.at.length - 1], out: Found[] = []; let next = 0, best: Found | undefined, from = -1;
  const ankle = (x: number, z: number) => { const h = ground(x, z), w = G.level - h; /* (it is a film of two centimetres, as the terraces are told) */ return w > 0.005 && w < 0.5 ? h : undefined; };
  for (let s = 40; s < end; s += 14) {
    const [px, pz] = pointAt(R.way, R.at, s); if (REGIONS[regionOf(biomeAt(px, pz))]?.name !== "Rice terraces") { if (best) out.push(best), (best = undefined), (from = -1); continue; }
    if (s < next) continue; if (from < 0) from = s;
    const [qx, qz] = pointAt(R.way, R.at, s + 8), l = Math.hypot(qx - px, qz - pz) || 1, dx = (qx - px) / l, dz = (qz - pz) / l;
    for (const side of [1, -1]) for (const off of [11, 16, 23, 32, 44]) {
      const x = px + dz * side * off, z = pz - dx * side * off, mid = ankle(x, z); if (mid === undefined || !free(s, x, z, 9)) continue;
      // (which way the terrace runs: the row stands along it, looking to us)
      for (let a = 0; a < 6; a++) {
        const az = a * 0.5236, fx = Math.sin(az), fz = Math.cos(az), toUs = (px - x) * fx + (pz - z) * fz, k = toUs < 0 ? -1 : 1; if (![-8, -5, -2.5, 2.5, 5, 8].every((v) => { const h = ankle(x + v * fz, z - v * fx); return h !== undefined && Math.abs(h - mid) < 0.12; }) || ![-3, 2].every((u) => ankle(x + k * u * fx, z + k * u * fz) !== undefined)) continue;
        const worth = (1.3 - off / 60) * (0.7 + 0.3 * Math.abs(toUs) / off) * (0.85 + 0.3 * hash2(Math.round(s), a + 7 * off, 884)); if (!best || worth > best.worth) best = { s: Math.round(s * 4) / 4 + 0.1, as: `mark:crew:planters:${1 + Math.floor(9000 * hash2(seed, Math.round(s), 885))}:${(k > 0 ? az : az + Math.PI).toFixed(3)}:${x.toFixed(2)}:${z.toFixed(2)}`, x, z, r: 10, worth, name: "planters" };
      }
    }
    if (s - from > 520) { if (best) out.push(best); (best = undefined), (from = -1), (next = s + 260); }
  }
  if (best) out.push(best); return out;
}
/** Who stands there, as their place was told. */
export function crewAt(told: string) { const [, a, b, c, d] = told.split(":"), az = Number(b), x = Number(c), z = Number(d), fx = Math.sin(az), fz = Math.cos(az); return planters(Number(a), { n: 4 + (Number(a) % 3) }).map((h) => ({ kind: h.kind, x: x + h.u * fx + h.v * fz, z: z + h.u * fz - h.v * fx, fx: Math.sin(az - h.turn), fz: Math.cos(az - h.turn) })); }
