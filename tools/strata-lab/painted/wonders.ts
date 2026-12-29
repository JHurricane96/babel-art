// The great thing of a country, one for each time the road goes through it (docs/strata-lands-anew.md): what it is made of, what ground it wants, and where on the day's road it is seen best. The seven newer countries have theirs in their
// marks (marks.ts); these are for the older ones, whose land is another every day, so the place is looked for and not told. Nothing of it is fixed: measures, pieces, side and place come from the day's seed.
// Planned with the road (road.ts, `plots`), made as every mark is (sites.ts, `mark:wonder:...`).
import { hash2, smooth } from "../vista/common";
import { G, biomeAt, ground } from "../vista/land";
import { pointAt } from "../vista/journey";
import { REGIONS, regionOf } from "./regions";
import { LANDS } from "../concept/models/painted-lands";
import type { Params } from "../concept/models/types";

/** One piece of it: metres from its middle, `u` along the way it faces, `v` to the right of that; `turn`: radians from there. Each stands on the ground where it is; what finds none that is even enough (`up`, m under its `r`) or dry is left out, but the first, without which there is nothing. */
export interface Piece { model: string; seed: number; params?: Params; u: number; v: number; turn?: number; r: number; up?: number; size?: number; sink?: number; /** It may stand in water. */ wet?: boolean; /** It stands by its middle and not by the lowest of its ground. */ mid?: boolean }
export interface Wonder {
  name: string;
  /** How far all of it reaches (m), how high it is; how uneven its ground may be; how far from the road, from and to. */
  r: number; tall: number; up: number; off: [number, number];
  /** level: as even as can be; slope: ground that rises away from the road; crest: higher than what is round it; shore: at the water's edge, facing it or us. */
  lie: "level" | "slope" | "crest" | "shore";
  /** Its front: to the road as one comes, or along it. */
  faces?: "way" | "along";
  /** Where trees stand close: a gap in them between it and the road. */
  glade?: boolean;
  pieces(R: (k: number) => number, /** How much its ground rises along its front (m a metre; less than 0: down toward us). */ rise: number): Piece[];
  /** Who is about, and what they keep: as in sites.ts, from its middle. */
  folk?(R: (k: number) => number): { kind: string; u: number; v: number; turn: number }[];
  flocks?(R: (k: number) => number): { group: [string, number, number][]; u: number; v: number; room: number }[];
}
/** By the country's name (regions.ts, `REGIONS`). More than one: another each time the country comes. */
export const WONDERS: Record<string, Wonder[]> = {};
const of = (seed: number) => (k: number) => hash2(seed, k, 887);
export const wonderOf = (name: string) => Object.values(WONDERS).flat().find((w) => w.name === name);
/** All there is to make of one, as its place in the world was told: `NAME:seed:azimuth:x:z`. */
export function wonderAt(told: string) {
  const [name, a, b, c, d] = told.split(":"), w = wonderOf(name), seed = Number(a), az = Number(b), x = Number(c), z = Number(d); if (!w) return undefined;
  const R = of(seed), fx = Math.sin(az), fz = Math.cos(az), at = (u: number, v: number): [number, number] => [x + u * fx + v * fz, z + u * fz - v * fx], rise = (ground(...at(w.r * 0.6, 0)) - ground(...at(-w.r * 0.6, 0))) / (1.2 * w.r);
  return { w, R, x, z, az, at, rise, pieces: w.pieces(R, rise) };
}
/** How even the ground is round a place, how high, whether dry. */
function lies(x: number, z: number, r: number) { let lo = 1e9, hi = -1e9, dry = true; for (let k = 0; k < 9; k++) { const q = k ? r : 0, h = ground(x + Math.cos(k * 0.785) * q, z + Math.sin(k * 0.785) * q); if (G.level > h - 0.35) dry = false; lo = Math.min(lo, h), hi = Math.max(hi, h); } return { lo, hi, dry }; }
const wet = (x: number, z: number) => { const h = ground(x, z); return !G.lava && G.level - h > 0.3; };
export interface Found { s: number; as: string; x: number; z: number; r: number; /** What it was found worth. */ worth: number; name: string }
/** Where the day's stand. `free(x, z, r)`: nobody walks there and nothing else is there. `only`: these kinds alone, whether or not their models are there (to try the search by itself). */
export function wondersOn(R: { way: [number, number][]; at: number[] }, seed: number, free: (s: number, x: number, z: number, r: number) => boolean, all = WONDERS, have = (w: Wonder) => w.pieces(of(1), 0).every((p) => p.model in LANDS)): Found[] {
  const end = R.at[R.at.length - 1], out: Found[] = [], runs: { name: string; from: number; to: number }[] = [], times: Record<string, number> = {};
  for (let s = 0; s < end; s += 60) { const [x, z] = pointAt(R.way, R.at, s), name = REGIONS[regionOf(biomeAt(x, z))]?.name ?? "", was = [...runs].reverse().find((q) => q.name === name && s - q.to < 260); if (was) was.to = s; else runs.push({ name, from: s, to: s }); }
  for (const q of runs) {
    const l = (all[q.name] ?? []).filter(have), long = q.to - q.from; if (!l.length || long < 700) continue;
    const n = long > 3600 && l.length > 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const k = (times[q.name] = (times[q.name] ?? -1) + 1), w = l[(Math.floor(l.length * hash2(seed, 3, 883)) + k) % l.length], own = 1 + Math.floor(60000 * hash2(seed, 7 + k + 31 * Math.round(q.from / 60), 883)), got = place(R, w, q.from + long * (n > 1 ? (i ? 0.58 : 0.12) : 0.25), q.from + long * (n > 1 ? (i ? 0.92 : 0.42) : 0.86), own, (s, x, z, r) => free(s, x, z, r) && out.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 200));
      if (got) out.push(got);
    }
  }
  return out;
}
function place(R: { way: [number, number][]; at: number[] }, w: Wonder, from: number, to: number, seed: number, free: (s: number, x: number, z: number, r: number) => boolean): Found | undefined {
  const rnd = of(seed); let best: Found | undefined;
  for (let s = from; s < to; s += Math.max(24, (to - from) / 60)) {
    const [px, pz] = pointAt(R.way, R.at, s), [ax, az] = pointAt(R.way, R.at, s - 12), [bx, bz] = pointAt(R.way, R.at, s + 12), l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l;
    for (const side of [1, -1]) for (let k = 0; k < 5; k++) {
      const j = Math.round(s) * 11 + k * 2 + (side > 0 ? 1 : 0), off = w.r + w.off[0] + (w.off[1] - w.off[0]) * ((k + rnd(j)) / 5) ** 1.3, x = px + dz * side * off, z = pz - dx * side * off;
      if (!free(s, x, z, w.r)) continue;
      const g = lies(x, z, w.r * 0.8); if (!g.dry && w.lie !== "shore") continue; if (g.hi - g.lo > w.up) continue;
      // (its front: toward where one comes from, so that one walks into it; or the way the ground falls, for what lies on a slope)
      const back = pointAt(R.way, R.at, Math.max(0, s - 1.1 * off)), face = w.faces === "along" ? Math.atan2(dx, dz) : Math.atan2(back[0] - x, back[1] - z), fx = Math.sin(face), fz = Math.cos(face), h = ground(x, z);
      let suits = 1;
      if (w.lie === "level") suits = 1.3 - (g.hi - g.lo) / w.up;
      else if (w.lie === "slope") { const rise = (ground(x - fx * w.r, z - fz * w.r) - ground(x + fx * w.r, z + fz * w.r)) / (2 * w.r); if (rise < 0.03) continue; suits = smooth(0.03, 0.16, rise) + 0.15; }
      else if (w.lie === "crest") { let m = 0; for (let a = 0; a < 8; a++) m += ground(x + 90 * Math.cos(a * 0.785), z + 90 * Math.sin(a * 0.785)) / 8; suits = 0.15 + smooth(-2, 22, h - m); }
      else { let n = 0; for (let a = 0; a < 16; a++) if (wet(x + (w.r + 9) * Math.cos(a * 0.3927), z + (w.r + 9) * Math.sin(a * 0.3927))) n++; if (n < 3 || n > 12) continue; suits = 0.4 + 0.6 * smooth(3, 7, n); }
      // how long it is before us as we come, and how large
      let seen = 0; const top = h + 0.62 * w.tall;
      for (let b = 30; b <= 420; b += 30) {
        if (s - b < 0) break; const [ex, ez] = pointAt(R.way, R.at, s - b), [nx, nz] = pointAt(R.way, R.at, s - b + 25), D = Math.hypot(x - ex, z - ez), ey = ground(ex, ez) + 3.2, turn = Math.abs(Math.atan2(Math.sin(Math.atan2(x - ex, z - ez) - Math.atan2(nx - ex, nz - ez)), Math.cos(Math.atan2(x - ex, z - ez) - Math.atan2(nx - ex, nz - ez)))); if (turn > 0.75) continue;
        let clear = true; for (let q = 0.12; q < 0.93 && clear; q += 0.09) if (ground(ex + (x - ex) * q, ez + (z - ez) * q) > ey + (top - ey) * q) clear = false;
        if (clear) seen += Math.min(1, (2.2 * w.tall) / D) * (turn < 0.42 ? 1 : 0.55);
      }
      const worth = suits * (0.15 + seen) * (0.88 + 0.24 * rnd(j + 7777));
      if (seen > 0.5 && (!best || worth > best.worth)) best = { s: Math.round(s * 4) / 4, as: `mark:wonder:${w.name}:${seed}:${face.toFixed(3)}:${x.toFixed(2)}:${z.toFixed(2)}`, x, z, r: w.r, worth, name: w.name };
    }
  }
  return best;
}
