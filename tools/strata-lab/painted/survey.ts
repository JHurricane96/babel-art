// Looking a day's land over by arithmetic, nothing drawn: what a view from a place is like, and whether a scene could be
// staged in it. (concept/views.ts counts a day's; the page finds the places it shows.) World metres: x east, z north; an
// azimuth is radians from north toward east.
import { KIND } from "../vista/common";
import { ZONE, BIOMES } from "../../../engine/strata/biomes";
import { G, biomeAt, ground, groundKind } from "../vista/land";
import { regionOf } from "./regions";
import { sheer } from "./road";

export const RAYS = 36,
  /** Rays in a view: 70 degrees. */
  WIDE = 7,
  /** The eye's height (m). */
  UP = 4;
const DIST: number[] = [];
for (let d = 4; d < 12000; d *= 1.12) DIST.push(d);

/** Shares: land in the face, ground seen well below; ridges seen one behind another; how far (m); the skyline's height (degrees). */
export interface View {
  face: number;
  below: number;
  ridges: number;
  far: number;
  sky: number;
}
/** One line of sight over land whose height is `at`. */
export function look(at: (x: number, z: number) => number, x: number, z: number, az: number, reach = 12000, up = UP): View {
  const eye = at(x, z) + up,
    s = Math.sin(az),
    c = Math.cos(az);
  let top = -Infinity,
    face = 0,
    below = 0,
    ridges = 0,
    far = 0,
    hidden = 0;
  for (const d of DIST) {
    if (d > reach) break;
    const h = at(x + s * d, z + c * d),
      a = (h - eye) / d;
    if (a > top) {
      if (hidden > 0.12 * d) ridges++;
      hidden = 0;
      if (d < 60 && a > 0.05) face = 1;
      if (d > 90 && d < 900 && eye - h > 18) below = 1;
      top = a;
      far = d;
    } else hidden += d * 0.12;
  }
  return { face, below, ridges, far, sky: (Math.atan(top) * 180) / Math.PI };
}
export const mean = (r: View[]): View => {
  const m = (k: keyof View) => r.reduce((a, x) => a + x[k], 0) / r.length;
  return { face: m("face"), below: m("below"), ridges: m("ridges"), far: m("far"), sky: m("sky") };
};
/** Land with the crowns of a dense wood on it, from some way off a place (what stands near is seen through, and known tree by tree): so high does it hide what lies behind (m). A clearing in the giant forest looked down into a valley by the land alone, and into trees by the eye. */
const CROWNS: Record<string, number> = { "Giant forest": 24 };
export const wooded = (at: (x: number, z: number) => number, x: number, z: number) => (u: number, v: number) => at(u, v) + (Math.hypot(u - x, v - z) > 130 && !(ground(u, v) < G.level) ? (CROWNS[BIOMES[biomeAt(u, v)]?.name ?? ""] ?? 0) : 0);
/** The views round a place, one every 20 degrees, with the azimuth each looks along. */
export function round(x: number, z: number): { az: number; v: View }[] {
  const rays = Array.from({ length: RAYS }, (_, i) => look(ground, x, z, (i * 2 * Math.PI) / RAYS));
  return Array.from({ length: RAYS / 2 }, (_, j) => ({ az: ((2 * j + 3) * 2 * Math.PI) / RAYS, v: mean(Array.from({ length: WIDE }, (_, k) => rays[(2 * j + k) % RAYS])) }));
}
/** A view with a scene's bones: open before you, land well below over a good part of it, and depth. */
export const grand = (v: View) => v.face < 0.15 && v.below >= 0.55 && v.ridges >= 1 && v.far > 1200 && v.sky < 14,
  /** With less: open, some depth. */
  fair = (v: View) => v.face < 0.15 && v.ridges >= 0.8 && v.far > 1000 && v.sky < 14,
  score = (v: View) => v.below + 0.35 * Math.min(4, v.ridges) + 0.05 * Math.min(12, v.far / 1000) - v.face * 2;
/** Could a scene be put into this view? Grass to stand on, nearly level round the camera, and before it ground that a
 * herd could come up: nowhere too steep for 220 m, dry, and a valley to come out of. */
export function stage(x: number, z: number, az: number) {
  const h0 = ground(x, z),
    s = Math.sin(az),
    c = Math.cos(az);
  for (let i = 0; i < 8; i++) if (Math.abs(ground(x + 16 * Math.cos(i * 0.785), z + 16 * Math.sin(i * 0.785)) - h0) > 4.5) return false;
  let last = h0,
    low = 0,
    grass = 0;
  for (let d = 10; d <= 220; d += 10) {
    const px = x + s * d,
      pz = z + c * d,
      h = ground(px, pz);
    if (G.level > h || Math.abs(h - last) > 5) return false;
    const k = groundKind(px, pz, h, Math.abs(h - last) / 10, biomeAt(px, pz))[0];
    if (k === KIND.GRASS || k === KIND.ALPINE || k === KIND.PATH) grass++;
    last = h;
    low = Math.max(low, h0 - h);
  }
  return grass >= 16 && low > 14;
}
/** A place with something to see: where, which way to look, what grows there, and whether a scene can be staged. */
export interface Spot {
  /** Metres along the day's walk. */
  at: number;
  x: number;
  z: number;
  az: number;
  staged: boolean;
  biome: number;
  score: number;
  /** It lies on the day's road, so far along it (road.ts). */
  on?: number;
}
/** Where to begin. The world's journey is some 250 km and a day walks 40: the 40 that pass through the most kinds of country, none of them for too long. (From its beginning,
 * as it was, a day might see little but one climate's scrub.) Metres along the journey. */
export function begin(point: (s: number) => [number, number], total: number, day: number, step = 500): number {
  const b: number[] = [];
  const lake: number[] = [];
  for (let s = 0; s <= total; s += step) {
    const [x, z] = point(s);
    b.push(biomeAt(x, z));
    // (is there water to go along near by?)
    let wet = 0;
    for (let k = 0; k < 12 && !wet; k++) {
      const h = ground(x + Math.cos(k * 1.047) * (k < 6 ? 180 : 360), z + Math.sin(k * 1.047) * (k < 6 ? 180 : 360));
      if (G.level > h + 0.6) wet = 1;
    }
    lake.push(wet);
  }
  const w = Math.round(day / step),
    // (ice has little to look at; what has trees, flowers or herds more)
    dear = (k: number) => (BIOMES[k].zone === ZONE.ICE ? 0.4 : BIOMES[k].name === "Salt pan" ? 0.6 : 1);
  let best = 0,
    most = -1;
  // (land in regions, each unlike the next: as many kinds as can be, each for a good while, none twice if it can be helped)
  const parts = b.map((k) => (k === 255 ? -1 : regionOf(k)));
  if (parts.some((r) => r >= 0)) {
    for (let i = 0; i + w <= parts.length; i++) {
      const long = new Map<number, number>();
      let turns = 0;
      for (let k = i; k < i + w; k++) if (parts[k] >= 0) long.set(parts[k], (long.get(parts[k]) ?? 0) + step), (turns += k > i && parts[k] !== parts[k - 1] ? 1 : 0);
      let v = 0;
      for (const m of long.values()) v += Math.min(1, m / 2400) - Math.max(0, m - 6500) / 9000;
      v -= 0.12 * Math.max(0, turns + 1 - long.size);
      if (v > most + 1e-6) (most = v), (best = i);
    }
    return best * step;
  }
  for (let i = 0; i + w <= b.length; i++) {
    const n = new Map<number, number>(),
      z = new Map<number, number>();
    for (let k = i; k < i + w; k++) if (b[k] !== 255) n.set(b[k], (n.get(b[k]) ?? 0) + 1), z.set(BIOMES[b[k]].zone, (z.get(BIOMES[b[k]].zone) ?? 0) + dear(b[k]));
    let v = 0;
    for (const c of z.values()) v += c >= 3 ? 2 + Math.min(1, c / 12) - Math.max(0, c / w - 0.35) * 5 : c * 0.3;
    for (const [k, c] of n) if (c >= 3) v += dear(k);
    // (a little ice is a wonder, much of it a white hour)
    let ice = 0;
    for (const [k, c] of n) if (BIOMES[k].zone === ZONE.ICE) ice += c / w;
    v -= Math.max(0, ice - 0.08) * 14;
    v += Math.min(4, (16 * lake.slice(i, i + w).reduce((a, x) => a + x, 0)) / w);
    if (v > most + 1e-6) (most = v), (best = i);
  }
  return best * step;
}
/** The best view from the way itself, `s` metres along it, whatever it is like there. */
export function spot(point: (s: number) => [number, number], s: number, /** What is built near by (x, z, r): one does not look at a wall. */ built: [number, number, number][] = []): Spot {
  const [x, z] = point(s),
    // (toward what stands up some way off: a tower, a cone, a dune's crest)
    worth = (v: View) => score(v) + 1.6 * Math.min(1, Math.max(0, v.sky - 1.5) / 5) - 0.25 * Math.max(0, v.sky - 13),
    walled = (az: number) =>
      built.some(([a, b, r]) => {
        const d = Math.hypot(a - x, b - z),
          off = Math.atan2(a - x, b - z) - az;
        return d < r + 45 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.45 + Math.atan2(r, Math.max(1, d));
      }),
    all = round(x, z).map((o) => ({ ...o, w: worth(o.v) - (walled(o.az) ? 4 : 0) })),
    best = all.reduce((a, b) => (b.w > a.w ? b : a));
  return { at: s, x, z, az: best.az, staged: false, biome: biomeAt(x, z), score: score(best.v) };
}
/** The best places along a walk (`point` gives where it is `s` metres along), each at least `apart` metres from the next. */
export function spots(point: (s: number) => [number, number], total: number, step = 400, apart = 3500): Spot[] {
  const all: Spot[] = [];
  for (let s = 0; s < total; s += step) {
    const [x0, z0] = point(s),
      [x1, z1] = point(Math.min(total, s + 20)),
      l = Math.hypot(x1 - x0, z1 - z0) || 1;
    // (on cliff paths and islands only on the way itself)
    for (const off of sheer(x0, z0) ? [0] : [0, -90, 90]) {
      const x = x0 - ((z1 - z0) / l) * off,
        z = z0 + ((x1 - x0) / l) * off;
      const h = ground(x, z);
      if (G.level > h) continue;
      for (const { az, v } of round(x, z)) {
        if (!grand(v)) continue;
        const staged = stage(x, z, az);
        all.push({ at: s, x, z, az, staged, biome: biomeAt(x, z), score: score(v) + (staged ? 1.5 : 0) + (v.sky > 2.5 && v.sky < 12 ? 0.9 : 0) });
      }
    }
  }
  all.sort((a, b) => b.score - a.score);
  const kept: Spot[] = [];
  for (const o of all) if (kept.length < 12 && kept.every((k) => Math.abs(k.at - o.at) >= apart)) kept.push(o);
  return kept.sort((a, b) => a.at - b.at);
}
