// The day's life (docs/strata-animals.md, step 1): every group of animals on the land within 3 km of the road, from before first light to nightfall, minute by minute. They grow hungry, thirsty, hot, tired and afraid, and do what presses them most:
// to the grass, the water, the shade, a hill to look out from, far away to other pastures. Hunters go where prey is and take it or miss it; two bulls meet; at the only water about, everybody does. Nothing here knows of the road, but that nobody stays
// where walkers come by. **One day is lived, once** (the owner, 2026-12-29); so it is rich by how it is begun (`settle`): water, passes, crossings and the shower lie where the road goes by, and the need for them is greatest at the hour one is there. Then it runs freely. What came about is written down (`Met`); the scout (scout.ts) chooses from that. Arithmetic only, the same for page and Node; under 2 s.
import { BIOMES, ZONE } from "../../../../engine/strata/biomes";
import type { Doing, Group, Life, Meeting, Size, Weather } from "./kinds";
import { ALSO, AWAITS, DOES, type Does, FOLK, kindOfName, WAYS, type Way, wayOf } from "./ways";
import { G } from "../../vista/land";
import { cellOf, ground, middle, open, type Range, warmth } from "./range";
import { BY, WHO, ZONES } from "./who";

/** How much there is of it all: 1 is what the owner asked for now ("more common for now, we can tone it down later", 2026-12-29), something every 300 to 500 m. More or less live here by it, and more or fewer scenes are chosen (scout.ts). */
export const BUSY = 1;

/** Something that came about, and what the scout has to know of it: which way it went, how large it is, who is in it by kind, and what it needs of the place. */
export interface Met extends Meeting { face: number; size: Size; cast: [string, number][]; at?: Does["at"]; awaits: boolean }
/** What the day is: at which hour one is at which metre of the road, and the other way; its storm, if one may come up. */
export interface Hours { hour: (s: number) => number; at: (hour: number) => number; storm?: number }
/** One land along the road: from where to where, and its name (the same land a second time has another). */
export interface Land { from: number; to: number; name: number }
/** The clock the animals live by. It begins anew in each land, on the half hour next to the one at which we come into it, and goes there at a pace that is one of a few: so a road that becomes longer somewhere is nothing to the lands after it (docs/strata-animals.md, "A day that does not turn over"). A quarter of an hour off ours at most, and some minutes. */
export interface Clock extends Hours { lands: Land[]; /** In which land a metre of the road is, and at which hour that begins. */ land: (s: number) => Land & { begins: number; pace: number } }
export function clock(H: Hours, lands: Land[]): Clock {
  const end = lands[lands.length - 1].to, STEP = 0.03, all = lands.map((q) => ({ ...q, begins: Math.round(H.hour(q.from) * 2) / 2, pace: Math.exp(STEP * Math.round(Math.log(Math.max(1e-6, (H.hour(q.to) - H.hour(q.from)) / (q.to - q.from))) / STEP)) })),
    land = (s: number) => { let q = all[0]; for (const l of all) if (l.from <= s) q = l; return q; },
    hour = (s0: number) => { const s = Math.max(0, Math.min(end, s0)), q = land(s); return q.begins + (s - q.from) * q.pace; };
  return { lands, land, hour, at: (h) => { let q = all[0]; for (const l of all) if (l.begins <= h) q = l; return Math.max(q.from, Math.min(q.to, q.from + (h - q.begins) / q.pace)); }, storm: H.storm === undefined ? undefined : hour(H.at(H.storm)) };
}
const N_ = 5, SMALL = 1 / 60;
/** Whether a kind of animal lives in a biome: an elephant does not go up to the maple lakes, near as they may be. */
const homes = new Map<string, boolean>();
const lives = (kind: string, key: string, biome: number) => { const k = landKey(biome); if (k === key) return true; const id = `${kind} ${k}`; let v = homes.get(id); if (v === undefined) homes.set(id, (v = [...(BY[k] ?? []), ...(ALSO[k] ?? []).map((q) => q[0])].some((g) => kindOfName(g[0][0]) === kind))); return v; };
/** One group as it lives. */
interface Live {
  id: number; of: [string, number][]; kind: string; way: Way; n: number; key: string;
  x: number; z: number; home: [number, number];
  /** Its needs, 0 to 1: food, water, heat, rest, fear. */
  need: number[];
  doing: Doing; until: number;
  /** Where it is bound, point by point, and how fast. */
  goes: [number, number][]; pace: number;
  /** Its name: the mark in the land it was settled at. */
  slot: number;
  /** At which metre of the road it lived first, and at which hour that land begins. */
  s0: number; begins: number;
  /** At which hour we come by where it lives (99: never), and what it sets out for then: a way over a pass or through a river, in time to be at its best part when we are there. */
  ours: number; due?: { hour: number; way: [number, number][] };
  /** Has it nothing left to do with the living: all of it was taken. */
  gone?: boolean;
  /** Nothing is asked of it before this hour (it runs only when the hunters have come that near). */
  after: number; fed: number; duel: number; meal?: number; face: number;
  track: number[];
}
const DOINGS: Doing[] = ["graze", "rest", "drink", "bathe", "trek", "watch", "hunt", "feed", "flee", "court", "fight", "shelter"];
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** One number of some, to begin a row of chances with. */
export const mixed = (...k: number[]) => k.reduce((h, v) => { h = Math.imul(h ^ (v | 0), 0x9e3779b1); return (h ^ (h >>> 15)) >>> 0; }, 2166136261);
const some = <T>(r: () => number, l: [T, number][]): T => { let v = r() * l.reduce((s, q) => s + q[1], 0); for (const [k, w] of l) if ((v -= w) <= 0) return k; return l[l.length - 1][0]; };
/** The land's name in herds.ts for a biome. */
export const landKey = (biome: number) => WHO[BIOMES[biome]?.name ?? ""] ?? ZONES[BIOMES[biome]?.zone ?? -1] ?? "";

/** How much one is about at an hour (0 to 1): by day, in the first and last light, or by night too. */
const about = (w: Way, hour: number) => (w.about === "dusk" ? 0.35 + 0.65 * Math.max(0, 1 - Math.abs(hour - 6.5) / 3.2, 1 - Math.abs(hour - 18.8) / 3.2) : w.about === "night" ? 0.45 + 0.55 * Math.max(0, 1 - Math.abs(hour - 5.5) / 4, 1 - Math.abs(hour - 20) / 4) : 1);

/** The day's weather as a cause. The storm is the page's own (squall.ts): some two minutes, at the hour that day.ts of the page says. Light showers are ours: one to three a day, a quarter to half an hour each, where rain falls at all; and rather where peacocks live. */
export function weatherOf(seed: number, H: Clock, biome: (s: number) => number): Weather[] {
  const r = dice(seed * 31 + 7), out: Weather[] = [], end = H.lands[H.lands.length - 1].to, first = H.hour(0), last = H.hour(end), name = (s: number) => biome(Math.max(0, Math.min(end, s)));
  if (H.storm !== undefined && H.storm < last) { const s = H.at(H.storm); out.push({ from: H.storm, to: H.storm + 0.06, s: [s - 400, s + 700], is: "storm" }); }
  const wet = (s: number) => { const b = name(s), z = BIOMES[b]?.zone ?? -1, k = landKey(b); return ALSO[k]?.some((q) => q[0][0][0] === "peacock") ? 1 : z === ZONE.OCEANIC || z === ZONE.RAINFOREST || z === ZONE.MONSOON ? 0.5 : z === ZONE.CONTINENTAL || z === ZONE.BOREAL || z === ZONE.SAVANNA ? 0.25 : 0; };
  // (each land has one that may come, by its own chances; and the day takes the likeliest of them, so that no land's shower hangs on another's)
  const may: { w: Weather; v: number; all: boolean }[] = [];
  for (const l of H.lands) {
    const q = H.land(l.from), own = dice(mixed(seed, 31, l.name)), long1 = (l.to - l.from) * q.pace;
    for (let k = 0; k < 12; k++) {
      const u = long1 * own(), long = 0.25 + 0.3 * own(), luck = own(), h = q.begins + u, at = (v: number) => q.from + v / q.pace, w = wet(at(u + long / 2));
      if (!w || h < first + 0.8 || h + long > last - 0.8) continue;
      const s: [number, number] = [Math.round(at(u) - 350), Math.round(at(u + long) + 350)];
      // (none before a cave or in it: there it would rain through the roof)
      let roof = false; for (let a = s[0] - 300; a < s[1] + 300; a += 100) roof ||= BIOMES[name(a)]?.name === "Glowing caves";
      if (roof) continue;
      may.push({ w: { from: h, to: h + long, s, is: "rain" }, v: luck ** (1 / (w * long1)), all: [u, u + long / 2, u + long].every((v) => wet(at(v)) === 1) }); break;
    }
  }
  // (the first one where peacocks live, if we come through such a land: they dance in it)
  may.sort((a, b) => b.v - a.v); const dance = may.findIndex((q) => q.all); if (dance > 0) may.unshift(...may.splice(dance, 1));
  let n = 1 + Math.floor(3 * r());
  for (const { w } of may) if (n > 0 && !out.some((o) => w.from < o.to + 1 && w.to > o.from - 1)) out.push(w), n--;
  return out.sort((a, b) => a.from - b.from);
}

/** The day with all that came about in it, and how its hunts went. */
export type Lived = Omit<Life, "meets"> & { meets: Met[]; hunts: { tried: number; caught: number }; /** Each group's, by its place in `groups`: what its chances hang on; and at which metre of the road it lived first. */ names: number[]; homes: number[] };
/** The day, lived. */
export function live(R: Range, H: Clock, weather: Weather[], seed: number, { busy = BUSY, bodies = false }: { busy?: number; /** Also those whose bodies have still to be made. */ bodies?: boolean } = {}): Lived {
  let cur = dice(seed), slot = 0;
  const /** From here on the chances of this one, whatever others have asked for. */ own = (...k: number[]) => { cur = dice(mixed(seed, ...k)); }, r = () => cur(), all: Live[] = [], meets: Met[] = [], tally = { tried: 0, caught: 0 }, T0 = H.hour(0) - 1.5, T1 = H.hour(1e9) + 0.2,
    level = (x: number, z: number) => { const c = cellOf(R, x, z); return c < 0 ? undefined : c; },
    /** One of that kind can stand there. */
    can = (w: Way, c: number) => c >= 0 && (R.is[c] === 1 ? R.steep[c] <= w.climbs && (w.wet === undefined || R.deep[c] > 0.05 || R.water[c] < 130) : R.is[c] === 2 && w.wet !== undefined && w.swims > 100 && R.deep[c] < 1.6),
    /** Whether it can go straight on from one place to another: 0 no, 1 yes, 2 through water. */
    straight = (w: Way, x0: number, z0: number, x1: number, z1: number) => {
      const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 12));
      let deep = 0, over = 1;
      for (let k = 0; k <= n; k++) {
        const c = cellOf(R, x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n);
        if (c < 0 || R.is[c] === 0 || R.is[c] > 2) return 0;
        if (R.is[c] === 2) { if ((deep += d / n) > w.swims) return 0; over = 2; } else { deep = 0; if (R.steep[c] > w.climbs * 1.15) return 0; }
      }
      return over;
    },
    /** Near the road, where it is looked at closely: the very spot, not only its square. */
    firm = (w: Way, c: number, x: number, z: number) => {
      if (R.off[c] > 1050) return true;
      const y = ground(x, z), deep = G.level - y;
      if (deep > (w.swims > 100 ? 1.5 : 0.5) || (!w.wet && deep > 0.7)) return false;
      return deep > 0.05 || Math.min(Math.abs(ground(x + 5, z) - y), Math.abs(ground(x, z + 5) - y)) / 5 < w.climbs;
    },
    rains = (g: { x: number; z: number }, hour: number) => { const c = cellOf(R, g.x, g.z), s = c < 0 ? -1e9 : R.near[c]; return weather.find((w) => (w.is === "rain" || w.is === "storm") && hour >= w.from && hour <= w.to + (w.is === "storm" ? 0.1 : 0) && s > w.s[0] && s < w.s[1]); };
  // -- who lives where. Near the road (where one can see them) so many to a kilometre of it, further off so many to a square kilometre, and few
  const pick = (c: number, hunters = false) => {
      const key = R.is[c] === 1 || R.is[c] === 2 ? landKey(R.biome[c]) : "", own = (BY[key] ?? []).filter((g) => !FOLK.test(g[0][0]) && wayOf(g[0][0]));
      const l: [[string, number, number][], number][] = [...own.map((g) => [g, WAYS[kindOfName(g[0][0])]?.hunts ? 0.6 : 1] as [typeof g, number]), ...(ALSO[key] ?? []).map(([g, k]) => [g, k * Math.max(3, own.length)] as [typeof g, number])];
      const known = bodies ? l : l.filter(([g]) => !AWAITS.has(kindOfName(g[0][0])));
      const some1 = hunters ? known.filter(([g]) => Object.values(WAYS[kindOfName(g[0][0])]?.hunts ?? {}).some((v) => v >= 0.35) && WAYS[kindOfName(g[0][0])].big > 1) : known;
      return some1.length ? some(r, some1) : undefined;
    },
    /** Where the way to the water ends from a square, and how far that is. */
    spring = (c: number) => { let k = 0; while (R.toWater[c] >= 0 && R.toWater[c] !== c && k++ < 60) c = R.toWater[c]; return R.water[c] === 0 ? c : -1; },
    settle = (x0: number, z0: number, wide: number, near: boolean, hunters = false, who?: [string, number, number][]) => {
      const c0 = cellOf(R, x0, z0), g = c0 < 0 ? undefined : (who ?? pick(c0, hunters)), way = g && WAYS[kindOfName(g[0][0])];
      if (!g || !way) return false;
      // (of some places the best: in the open to those who walk by, its water within their sight, good grass)
      let best: [number, number, number] | undefined, most = 0;
      for (let k = 0; k < (near ? 26 : 8); k++) {
        const a = 6.283 * r(), d = wide * Math.sqrt(r()), x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d, q = cellOf(R, x, z);
        if (!can(way, q) || R.off[q] < (way.wet ? 22 : 40) || landKey(R.biome[q]) !== landKey(R.biome[c0])) continue;
        let v = 0.5 + 0.5 * R.grass[q];
        if (near) {
          const e = way.thirsty ? spring(q) : -1;
          v *= (R.off[q] < 420 ? 1 : 0.5) * (e >= 0 && R.off[e] < 320 ? 2 : 1) * (1.2 - R.wood[q]) * (all.some((o) => Math.hypot(o.x - x, o.z - z) < 160 && !(way.hunts?.[o.kind] ?? o.way.hunts?.[kindOfName(g[0][0])])) ? 0.2 : 1);
          // (hunters near what they hunt)
          if (way.hunts) v *= 0.4 + Math.max(0, ...all.map((o) => (way.hunts![o.kind] ?? 0) * Math.max(0, 1 - Math.hypot(o.x - x, o.z - z) / 900)));
        }
        if (v > most && firm(way, q, x, z)) (most = v), (best = [x, z, q]);
      }
      if (!best) return false;
      const [x, z, q] = best, ours = near ? H.hour(R.near[q]) : 99, made: Live = { slot, s0: R.near[q], begins: H.land(R.near[q]).begins, id: all.length, of: g.map(([name, a0, b0]) => [name, a0 + Math.floor((b0 - a0 + 0.999) * r())] as [string, number]).filter((q) => q[1] > 0), kind: kindOfName(g[0][0]), way, n: 0, key: landKey(R.biome[q]), x, z, home: [x, z], need: [0.3 + 0.5 * r(), 0.2 + 0.5 * r(), 0, 0.2 + 0.4 * r(), 0], doing: "rest", until: 0, goes: [], pace: way.walk, ours, after: 0, fed: 0, duel: 0, face: 6.283 * r(), track: [] };
      if (near) {
        // (thirst comes round every so many hours: so that it is greatest as we come by; and hunger with those who hunt)
        if (way.thirsty) made.need[1] = 0.8 - ((ours - 0.35 * r() - T0) / way.thirsty) % 0.75;
        if (way.hunts) (made.fed = ours - 0.05 - 0.3 * r()), (made.need[0] = 0.5);
        if (way.rivals) made.duel = ours - 0.6;
        if (way.treks && r() < 0.8 * way.treks) pass(made);
      }
      all.push(made);
      return true;
    },
    /** A herd that goes far: over the road before us or beside it, or through the river, just as we are there. */
    pass = (g: Live) => {
      const s = R.near[cellOf(R, g.x, g.z)], h = H.hour(s), S0 = H.at(h);
      // (a river within sight, if there is one; else the road itself, some 300 m on, or a line beside it)
      let mid: [number, number] | undefined, wet = false;
      for (let k = 0; k < 160 && !mid; k++) { const a = 6.283 * r(), d = 600 * Math.sqrt(r()), x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d, c = cellOf(R, x, z); if (c >= 0 && R.is[c] === 2 && R.off[c] > 60 && R.off[c] < 420 && g.way.swims) (mid = [x, z]), (wet = true); }
      if (!mid) { const c0 = cellOf(R, g.x, g.z), k = R.near[c0]; let c = -1; for (let i = 0; i < 40 && c < 0; i++) { const a = 6.283 * r(), d = 60 + 240 * r(), q = cellOf(R, g.x + Math.sin(a) * d, g.z + Math.cos(a) * d); if (can(g.way, q) && R.off[q] < 260 && R.near[q] > k + 40) c = q; } if (c < 0) return; mid = middle(R, c); }
      for (let k = 0; k < 10; k++) {
        const a = 6.283 * r(), l = 700 + 500 * r(), A: [number, number] = [mid[0] + Math.sin(a) * l, mid[1] + Math.cos(a) * l], a1 = a + Math.PI + (r() - 0.5), B: [number, number] = [mid[0] + Math.sin(a1) * l, mid[1] + Math.cos(a1) * l];
        if ([A, B].some((p) => { const c = cellOf(R, ...p); return !can(g.way, c) || !lives(g.kind, g.key, R.biome[c]); })) continue;
        const first = route(g.way, A, mid), then = first && route(g.way, first[first.length - 1], B);
        if (!first || !then || (wet && ![...first, ...then].length)) continue;
        const long = pathLong({ x: A[0], z: A[1] }, first), when = H.hour(Math.min(S0, R.near[cellOf(R, ...mid)] - (wet ? 120 : 260)));
        (g.x = A[0]), (g.z = A[1]), (g.home = [...A]), (g.due = { hour: when - long / (g.way.walk * 3600), way: [...first, ...then] });
        return;
      }
    };
  const end = R.near.reduce((a, b) => Math.max(a, b), 0);
  // (every 220 m a mark, moved a little by its own chances: whoever lives there is called by it)
  for (const { from, to, name } of H.lands) for (let k0 = 0, s = from + 60; s < to; k0++, own(1, name, k0, 9), s = from + (60 + 220 * k0 + 140 * (r() - 0.5)) / busy) {
    own(1, name, k0), (slot = mixed(1, name, k0));
    const [x, z] = R.at(s);
    // (most of a flooded forest is too deep for whoever was picked: then somebody else)
    for (let k = 0; k < 4 && !settle(x, z, 520, true); k++);
  }
  // (and in every land that has hunters some of them every few kilometres, when those they hunt are there)
  // (and peacocks where a shower comes over their land as we go through it)
  for (const w of weather) if (w.is === "rain") for (let s = w.s[0] + 350; s < w.s[1] - 300; s += 420) { const c = cellOf(R, ...R.at(s)), g = c < 0 ? undefined : ALSO[landKey(R.biome[c])]?.find((q) => q[0][0][0] === "peacock"); { const l = H.land(w.s[0]).name, k = Math.round((s - w.s[0]) / 420); own(2, l, k), (slot = mixed(2, l, k)); } if (g) settle(...R.at(s), 170, true, false, g[0]); }
  for (const { from, to, name } of H.lands) for (let k0 = 0, s = from + 900; s < to; k0++, own(3, name, k0, 9), s = from + (900 + 2350 * k0 + 900 * (r() - 0.5)) / busy) {
    own(3, name, k0), (slot = mixed(3, name, k0));
    settle(...R.at(s), 700, true, true);
  }
  const TILE = 25;
  for (let j = 0; j < R.h; j += TILE) for (let i = 0; i < R.w; i += TILE) {
    const c = Math.min(R.h - 1, j + 12) * R.w + Math.min(R.w - 1, i + 12), [X, Z] = middle(R, c).map((v) => Math.round(v / 40));
    own(4, X, Z), (slot = mixed(4, X, Z));
    if (R.off[c] > 700 && R.is[c] && r() < 0.7) settle(...middle(R, c), 480, false);
  }
  for (const g of all) g.n = g.of.reduce((s, q) => s + q[1], 0);
  const note = (g: Live, hour: number) => g.track.push(hour, g.x, g.z, DOINGS.indexOf(g.doing), ...g.need),
    tell = (hour: number, x: number, z: number, who: Live[], what: string, ends: string, size: Size, face: number, more: Partial<Met> = {}) =>
      void meets.push({ hour, x, z, who: who.map((g) => g.id), what, ends, size, face, cast: who.flatMap((g) => g.of.map((q) => [...q] as [string, number])), awaits: false, ...more }),
    // where to: some places tried, the best of them taken
    seek = (g: Live, near: number, far: number, worth: (c: number, x: number, z: number) => number, from: [number, number] = [g.x, g.z]) => {
      let best: [number, number] | undefined, most = 0;
      for (let k = 0; k < 14; k++) {
        const a = 6.283 * r(), d = near + (far - near) * Math.sqrt(r()), x = from[0] + Math.sin(a) * d, z = from[1] + Math.cos(a) * d, c = cellOf(R, x, z);
        if (!can(g.way, c) || R.off[c] < (g.way.wet ? 20 : 30) || !lives(g.kind, g.key, R.biome[c])) continue;
        const v = worth(c, x, z) * (0.8 + 0.4 * r());
        if (v > most && straight(g.way, g.x, g.z, x, z) && firm(g.way, c, x, z)) (most = v), (best = [x, z]);
      }
      return best;
    },
    be = (g: Live, doing: Doing, hour: number, long: number, to?: [number, number][], pace = g.way.walk) => { g.doing = doing; g.until = hour + long; g.goes = to ?? []; g.pace = pace; };
  // -- the hours
  const tiles = new Map<number, Live[]>(), KM = 700, spot = (x: number, z: number) => Math.floor(x / KM) * 100003 + Math.floor(z / KM);
  /** Who is within `d` metres (at most KM). */
  const round = (g: { x: number; z: number }, d: number) => { const out: Live[] = [], i = Math.floor(g.x / KM), j = Math.floor(g.z / KM); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of tiles.get((i + a) * 100003 + j + b) ?? []) if (q !== g && !q.gone && (q.x - g.x) ** 2 + (q.z - g.z) ** 2 < d * d) out.push(q); return out; };
  for (let m = 0, M = Math.ceil((T1 - T0) * 60); m <= M; m++) {
    const hour = T0 + m * SMALL, ours = H.at(hour);
    tiles.clear();
    for (const g of all) if (!g.gone) { const k = spot(g.x, g.z); (tiles.get(k) ?? tiles.set(k, []).get(k)!).push(g); }
    for (const g of all) {
      if (g.gone || g.after > hour) continue;
      const mine = Math.round((hour - g.begins) * 60);
      own(g.slot, mine);
      // (far off, in long steps)
      const slow = R.off[Math.max(0, cellOf(R, g.x, g.z))] > 1100 && g.doing !== "flee" && g.doing !== "hunt";
      if (slow && (mine + 6000 + g.slot) % 5) continue;
      const dt = (slow ? 5 : 1) * SMALL;
      if (g.after) { (g.after = 0), note(g, hour); continue; }
      const w = g.way, c = level(g.x, g.z);
      if (c === undefined) { g.gone = true; continue; }
      const temp = warmth(R.biome[c], hour), wet = rains(g, hour), busyNow = about(w, hour), shade = 1 - 0.7 * R.wood[c];
      // what grows in it, and what goes
      const N = g.need, at = g.doing, here = !g.goes.length;
      N[0] = Math.min(1, Math.max(0, N[0] + (at === "graze" && here ? -(w.hunts ? 0.1 : 0.55 + R.grass[c]) : at === "feed" ? -1.6 : 1 / w.hungry) * dt));
      N[1] = w.thirsty ? Math.min(1, Math.max(0, N[1] + (at === "drink" && here ? -5 : (1 + Math.max(0, temp - 20) / 18) / w.thirsty) * dt)) : 0;
      N[2] += ((Math.min(1, Math.max(0, (temp * shade - (at === "bathe" && here ? 14 : 0) - (wet ? 8 : 0) - w.hot + 6) / 12)) - N[2]) * Math.min(1, 2.5 * dt));
      N[3] = Math.min(1, Math.max(0, N[3] + (at === "rest" || at === "shelter" ? -0.9 : at === "flee" || at === "hunt" ? 0.9 : 0.16 + 0.2 * (1 - busyNow)) * dt));
      N[4] = Math.max(0, N[4] - 3.2 * dt);
      // on its way
      let left = g.pace * 3600 * dt;
      const legs = g.goes.length;
      if (at === "graze" && here) { // (step by step, feeding)
        const x = g.x + (r() - 0.5) * 16 + Math.sin(g.face) * 5, z = g.z + (r() - 0.5) * 16 + Math.cos(g.face) * 5, q = cellOf(R, x, z);
        if (can(w, q) && R.off[q] > 26 && (R.steep[q] < 0.3 || firm(w, q, x, z))) (g.x = x), (g.z = z); else g.face += 1.5 + 2 * r();
      }
      while (g.goes.length && left > 0) {
        const [x, z] = g.goes[0], d = Math.hypot(x - g.x, z - g.z);
        if (d > 1) g.face = Math.atan2(x - g.x, z - g.z);
        if (d <= left) (g.x = x), (g.z = z), g.goes.shift(), (left -= d);
        else (g.x += ((x - g.x) * left) / d), (g.z += ((z - g.z) * left) / d), (left = 0);
      }
      if (g.goes.length < legs) note(g, hour);
      if (g.meal !== undefined && !g.goes.length) (g.meal = undefined), be(g, "feed", hour, 0.6 + 0.5 * r()), note(g, hour);
      // walkers come by: nobody stays in their way
      const q = level(g.x, g.z) ?? c, off = R.off[q], ahead = R.near[q] - ours;
      if (off < 45 && ahead > -150 && ahead < 450 && !w.tame && at !== "watch" && at !== "flee") {
        const to = seek(g, 60, 170, (k) => (R.off[k] > 55 ? 1 : 0));
        if (to) be(g, "watch", hour, 0.12, [to], w.walk * 1.6), note(g, hour);
      }
      if (g.due && hour >= g.due.hour - 0.02 && g.doing !== "flee") { const l = pathLong(g, g.due.way); be(g, "trek", hour, l / (w.walk * 3600) + 0.05, g.due.way), (g.home = [...g.due.way[g.due.way.length - 1]]), fords(g, hour), (g.due = undefined), note(g, hour); continue; }
      // what it does by itself, now and then
      for (const D of DOING[g.kind] ?? []) {
        // (stags by themselves have no young with them)
        if ((D.what === "suckle" || D.what === "chase of the young") && g.of.every(([k]) => k === "stag")) continue;
        if (!D.doing.includes(g.doing) || (D.least ?? 1) > g.n || (D.rain !== undefined && D.rain !== !!wet) || (D.warm ?? -99) > temp || (D.hours && (hour < D.hours[0] || hour > D.hours[1]))) continue;
        if (r() > D.per * dt * (g.goes.length && D.what !== "in file" && D.what !== "howl" ? 0.4 : 1)) continue;
        const cell = level(g.x, g.z)!;
        if (D.at === "water" ? !(R.deep[cell] > 0.05 || R.water[cell] < 90) : D.at === "wood" ? R.wood[cell] < 0.2 : D.at === "steep" ? R.steep[cell] < 0.3 : D.at === "open" ? R.wood[cell] > 0.6 || R.steep[cell] > 0.4 || R.deep[cell] > 0.05 : false) continue;
        tell(hour, g.x, g.z, [g], D.what, some(r, D.ends), D.grand && g.n >= D.grand ? "great" : D.size, g.face, { at: D.at, ...(D.with && { cast: [...g.of, ...D.with] }), ...(D.with?.some(([k]) => AWAITS.has(k)) && { awaits: true }) });
      }
      // -- hunters: is anything about?
      if (w.hunts && (N[0] > 0.5 || (N[0] > 0.3 && r() < 0.1)) && g.fed < hour && g.doing !== "hunt" && g.doing !== "feed" && N[3] < 0.85 && r() < 0.35 * busyNow + 0.05) {
        let prey: Live | undefined, most = 0;
        for (const p of round(g, KM)) {
          const k = w.hunts[p.kind];
          if (!k || p.need[4] > 0.5) continue;
          const d = Math.hypot(p.x - g.x, p.z - g.z), v = (k * (0.5 + r())) / (0.4 + d / 500);
          if (v > most && d < w.sees * 1.2 && straight(w, g.x, g.z, p.x, p.z) === 1) (most = v), (prey = p);
        }
        if (prey) hunt(g, prey, hour);
      }
      if (g.due && hour > g.due.hour - 0.6) { if (hour >= g.until) be(g, "graze", hour, 0.2), note(g, hour); continue; }
      if (hour < g.until && !(g.goes.length === 0 && (g.doing === "trek" || g.doing === "watch") && r() < 0.2)) continue;
      // (not on a ledge, nor in the deep: off to better ground first)
      if (!firm(w, q, g.x, g.z)) { const to = seek(g, 15, 220, () => 1) ?? seek(g, 0, 120, () => 1, g.home); if (to) { be(g, "watch", hour, 0.08, [to]), note(g, hour); continue; } }
      // -- what next?
      const before = g.doing, thirsty = w.thirsty && R.water[q] < 6000 ? 1.5 * N[1] ** 1.6 : 0,
        l: [Doing, number][] = [
          ["graze", 1.15 * N[0] * (0.35 + 0.65 * busyNow) * (w.hunts && !DOING[g.kind]?.some((D) => D.what === "mousing" || D.what === "root" || D.what === "fishing") ? 0.25 : 1) + 0.12],
          ["rest", 0.9 * N[3] + (1 - busyNow) * 0.45 + N[2] * 0.6 * (R.wood[q] + 0.2)],
          ["drink", thirsty],
          ["bathe", w.bathes && R.water[q] < 3000 ? 1.2 * N[2] ** 1.5 + (N[2] > 0.3 ? 0.15 : 0) : 0],
          ["court", w.rivals && g.n > 1 && !w.hunts ? w.rivals * 0.55 * (0.4 + 0.6 * Math.max(0, 1 - Math.abs(hour - 7.5) / 3, 1 - Math.abs(hour - 18) / 2.6)) + (Math.abs(hour - g.ours) < 0.45 ? 0.35 * w.rivals : 0) : 0],
          ["trek", w.treks ? w.treks * (0.35 + 0.5 * Math.max(0, 0.5 - R.grass[q])) : 0.08],
          ["shelter", wet && !w.rain ? 1.1 : 0],
          ["watch", 0.14 + N[4]],
        ],
        next = l.map(([k, v]) => [k, v * (0.6 + 0.8 * r()) * (k === before ? 0.7 : 1)] as [Doing, number]).sort((a, b) => b[1] - a[1])[0][0];
      const range1 = w.tame || w.big < 2 ? 240 : 420;
      if (next === "graze") be(g, next, hour, 0.4 + 0.8 * r(), one(seek(g, 0, range1, (k) => 0.1 + R.grass[k] * (R.steep[k] > 0.5 && w.climbs < 1 ? 0.3 : 1), g.home)));
      else if (next === "rest") be(g, next, hour, 0.4 + 0.7 * r(), N[2] > 0.35 ? one(seek(g, 20, 600, (k) => 0.05 + R.wood[k])) : undefined);
      else if (next === "drink" || next === "bathe") { const way = toWater(g); be(g, next, hour, way.length ? pathLong(g, way) / (w.walk * 3600) + (next === "drink" ? 0.18 + 0.15 * r() : 0.3 + 0.4 * r()) : 0.15, way); }
      else if (next === "court") be(g, next, hour, 0.3 + 0.4 * r(), one(seek(g, 0, 250, (k) => (R.wood[k] < 0.4 ? 1 : 0.2) * (R.steep[k] < 0.3 || w.climbs > 1 ? 1 : 0.2))));
      else if (next === "trek") trek(g, hour);
      else if (next === "shelter") be(g, next, hour, 0.25, one(seek(g, 0, 400, (k) => 0.05 + R.wood[k])));
      else be(g, "watch", hour, 0.1 + 0.2 * r(), one(seek(g, 20, 300, (k) => 0.05 + Math.max(0, R.high[k] - R.high[q]) / 30)));
      note(g, hour);
      // -- and who is there already?
      if (g.doing === "court" && g.duel < hour) {
        const other = round(g, 650).find((p) => p.kind === g.kind && p.duel < hour && p.need[4] < 0.3 && straight(w, g.x, g.z, p.x, p.z) === 1);
        if (other) {
          const mx = (g.x + other.x) / 2, mz = (g.z + other.z) / 2, c2 = cellOf(R, mx, mz), t = hour + Math.hypot(g.x - mx, g.z - mz) / (w.walk * 3600), won = r() < 0.42 ? 0 : r() < 0.6 ? 1 : 2, face = Math.atan2(other.x - g.x, other.z - g.z);
          if (can(w, c2) && R.off[c2] > 26) {
            tell(t + 0.03, mx, mz, [g, other], "rivals", won === 0 ? "first won" : won === 1 ? "second won" : "parted", g.n + other.n > 13 ? "great" : "middle", face, { cast: [[male(g), 1], [male(other), 1]] });
            for (const [a, k] of [[g, 0], [other, 1]] as const) { const d = Math.max(1, Math.hypot(a.x - mx, a.z - mz)), s = Math.min(1, 14 / d); be(a, "fight", hour, t - hour + 0.12 + 0.05 * k, [[mx + (a.x - mx) * s, mz + (a.z - mz) * s]]); a.duel = hour + 1.5; note(a, hour); }
          }
        }
      }
      if ((g.doing === "drink" || g.doing === "bathe") && g.goes.length) {
        const [ex, ez] = g.goes[g.goes.length - 1], t = hour + pathLong(g, g.goes) / (w.walk * 3600), other = round({ x: ex, z: ez }, 140).find((p) => p !== g && p.kind !== g.kind && !w.hunts?.[p.kind] && (p.doing === "drink" || p.doing === "bathe") && p.until > t);
        if (other) tell(t + 0.03, ex, ez, [g, other], "waterhole", other.way.big > w.big + 1 ? "first waited" : w.big > other.way.big + 1 ? "second gave way" : "shared", "middle", g.face, { at: "water" });
      }
    }
  }
  // (at the end of the last minute, for so far they have come)
  for (const g of all) note(g, T0 + (Math.ceil((T1 - T0) * 60) + 1) * SMALL);
  return { day: seed, weather, meets: meets.sort((a, b) => a.hour - b.hour), hunts: tally, names: all.map((g) => g.slot), homes: all.map((g) => g.s0), groups: all.map((g) => ({ id: g.id, of: g.of, track: Array.from({ length: g.track.length / (4 + N_) }, (_, i) => { const o = i * (4 + N_), t = g.track; return { hour: t[o], x: t[o + 1], z: t[o + 2], doing: DOINGS[t[o + 3]], needs: t.slice(o + 4, o + 9) as Group["track"][number]["needs"] }; }) })) };

  function one(p?: [number, number]) { return p ? [p] : undefined; }
  function male(g: Live) { return g.of[0][0]; }
  function pathLong(g: { x: number; z: number }, l: [number, number][]) { let d = 0, x = g.x, z = g.z; for (const [a, b] of l) (d += Math.hypot(a - x, b - z)), (x = a), (z = b); return d; }
  /** Down to the water, corner by corner, as far as each is in a straight line. */
  function toWater(g: Live) {
    const out: [number, number][] = [];
    let c = cellOf(R, g.x, g.z), x = g.x, z = g.z;
    for (let k = 0; k < 300 && R.toWater[c] >= 0 && R.toWater[c] !== c; k++) {
      const next = R.toWater[c], p = middle(R, next);
      if (out.length && straight(g.way, x, z, p[0], p[1]) === 1) out[out.length - 1] = p;
      else { if (out.length) [x, z] = out[out.length - 1]; out.push(p); }
      c = next;
    }
    // (not all to one and the same spot)
    if (out.length) {
      const e = out[out.length - 1];
      for (let k = 0; k < 6; k++) { const q: [number, number] = [e[0] + (r() - 0.5) * 38, e[1] + (r() - 0.5) * 38], c1 = cellOf(R, ...q); if (can(g.way, c1) && firm(g.way, c1, ...q)) { out[out.length - 1] = q; break; } }
    }
    return out;
  }
  /** All together to other pastures, a kilometre or some, by what lies before them; through a river, if it must be. */
  function trek(g: Live, hour: number) {
    const w = g.way;
    for (let k = 0; k < 4; k++) {
      const a = 6.283 * r(), l = (w.treks ? 700 : 250) * (0.7 + r()), to: [number, number] = [g.x + Math.sin(a) * l, g.z + Math.cos(a) * l], c = cellOf(R, ...to);
      if (!can(w, c) || R.off[c] < 40 || R.off[c] > 2800 || !lives(g.kind, g.key, R.biome[c])) continue;
      const way = route(w, [g.x, g.z], to);
      if (!way) continue;
      be(g, "trek", hour, pathLong(g, way) / (w.walk * 3600) + 0.02, way), (g.home = to), fords(g, hour);
      return;
    }
    be(g, "watch", hour, 0.1);
  }
  /** Where its way goes through water that one swims, that is something to see. */
  function fords(g: Live, hour: number) {
    let x = g.x, z = g.z, d = 0;
    for (const [a, b] of g.goes) {
      const l = Math.hypot(a - x, b - z);
      for (let t = 0; t < l; t += 20) {
        const c = cellOf(R, x + ((a - x) * t) / l, z + ((b - z) * t) / l);
        if (c >= 0 && R.is[c] === 2) { if (g.n > 3) tell(hour + (d + t) / (g.way.walk * 3600), ...middle(R, c), [g], "crossing", r() < 0.8 ? "over" : "turned back", g.n >= 9 ? "great" : "middle", Math.atan2(a - x, b - z), { at: "water" }); return; }
      }
      (d += l), (x = a), (z = b);
    }
  }
  /** On foot from one place to another, round what is in the way (over squares, then straightened); at most some 2 km. */
  function route(w: Way, from: [number, number], to: [number, number]): [number, number][] | undefined {
    const a = cellOf(R, ...from), b = cellOf(R, ...to), came = new Map<number, number>(), cost = new Map<number, number>([[a, 0]]), heap: [number, number][] = [[0, a]], bx = b % R.w, bz = Math.floor(b / R.w), left = (c: number) => Math.hypot((c % R.w) - bx, Math.floor(c / R.w) - bz);
    if (a < 0 || b < 0) return undefined;
    for (let n = 0; heap.length && n < 5000; n++) {
      let i0 = 0;
      const [, c] = heap[0], last = heap.pop()!;
      if (heap.length) { for (;;) { let k = 2 * i0 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= last[0]) break; (heap[i0] = heap[k]), (i0 = k); } heap[i0] = last; }
      if (c === b) {
        const cells = [b]; for (let q = b; came.has(q) && q !== a; ) cells.push((q = came.get(q)!));
        cells.reverse();
        const pts = cells.map((q) => middle(R, q)), out: [number, number][] = []; pts[0] = from; pts[pts.length - 1] = to;
        // (straightened: as far on as one sees)
        for (let i = 0; i < pts.length - 1; ) { let j = Math.min(pts.length - 1, i + 14); while (j > i + 1 && !straight(w, ...pts[i], ...pts[j])) j--; out.push(pts[j]), (i = j); }
        return out;
      }
      const g0 = cost.get(c)!;
      for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) {
        const q = c + dz * R.w + dx;
        if (q === c || q < 0 || q >= R.is.length || !(R.is[q] === 1 ? R.steep[q] <= w.climbs : R.is[q] === 2 && w.swims > 0 && [q - 1, q + 1, q - R.w, q + R.w].some((o) => R.is[o] === 1))) continue;
        const e = g0 + (dx && dz ? 1.414 : 1) * (R.is[q] === 2 ? 1.3 : 1 + 1.5 * R.steep[q]);
        if (e < (cost.get(q) ?? 1e9)) { cost.set(q, e), came.set(q, c); let i = heap.length; const v: [number, number] = [e + left(q), q]; heap.push(v); while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; (heap[i] = heap[p]), (i = p); } heap[i] = v; }
      }
    }
    return undefined;
  }
  /** A hunt from the first look to its end: they creep near, are seen, sooner or later, and then it is legs and breath, second by second. Three of four fail by themselves; nothing here throws dice on how it ends. */
  function hunt(g: Live, p: Live, hour: number) {
    const w = g.way, v = p.way, d0 = Math.hypot(p.x - g.x, p.z - g.z), cover = Math.min(1, 1 - open(R, g.x, g.z, R.high[cellOf(R, g.x, g.z)] + 1, p.x, p.z, R.high[cellOf(R, p.x, p.z)] + 1) + 0.25 * r());
    // how near they come before somebody looks up
    let d = d0, t = 0;
    const eyes = v.sees * (0.55 - 0.35 * cover) * (p.doing === "rest" ? 0.6 : p.doing === "drink" || p.doing === "fight" ? 0.7 : 1);
    while (d > 14) { const step = Math.min(8, d * 0.12); (d -= step), (t += step / (d > eyes * 1.4 ? w.walk : w.walk * 0.5)); if (d < eyes && r() < 0.15 * (1.2 - d / eyes) * Math.min(1.6, 0.7 + p.n / 14)) break; }
    const dx = (p.x - g.x) / Math.max(1, d0), dz = (p.z - g.z) / Math.max(1, d0), began = hour + t / 3600, small = v.big < 2;
    const meet = (what: string, ends: string, size: Size, x: number, z: number, at: number, face: number) => { tally.tried++; if (ends === "caught") tally.caught++; tell(at, x, z, [g, p], what, ends, size, face); };
    const size: Size = small || p.n < 4 ? "middle" : "great";
    note(g, hour), note(p, hour);
    be(g, "hunt", hour, t / 3600, [[p.x - dx * d, p.z - dz * d]]), (g.pace = Math.max(0.3, (d0 - d) / Math.max(1, t)));
    // they stand together: horns outward, the young within
    if (v.stands && p.n >= v.stands && (v.big >= w.big + 1 || r() < 0.5)) {
      const lost = p.kind !== "elephant" && r() < 0.12;
      meet(p.kind === "elephant" ? "driven from the water" : "ring", lost ? "caught" : "driven off", "great", p.x - dx * 12, p.z - dz * 12, began, Math.atan2(dx, dz));
      p.need[4] = 0.6;
      be(p, "watch", hour, t / 3600 + 0.12);
      done(g, p, lost, began + 0.1, p.x, p.z);
      return;
    }
    // it runs, and which way: from them, where it is free; hunters that can run long are more than one, and cut off the corner
    let best = Math.atan2(dx, dz), far = 0;
    for (let k = -3; k <= 3; k++) { const a = Math.atan2(dx, dz) + k * 0.4, l = [600, 400, 250, 120, 60].find((q) => straight(v, p.x, p.z, p.x + Math.sin(a) * q, p.z + Math.cos(a) * q) === 1) ?? 0, u = l * (1 - 0.06 * Math.abs(k)); if (u > far) (far = u), (best = a); }
    const reach = [600, 400, 250, 120, 60].find((q) => q <= far + 60) ?? 60, weak = 0.84 + 0.18 * r(), team = 1 + 0.035 * Math.min(5, g.n - 1) * (w.long > 50 ? 1 : 0.6);
    let gap = Math.max(18, d), turns = 0, run = 0, s = 0, caught = false;
    for (; s < 240 && gap < 260; s++) {
      const tired = (long: number) => Math.min(1, Math.exp(-Math.max(0, s - long) / (long * 0.9))), vh = Math.min(w.run, 3 + 3.5 * s) * team * tired(w.long), vp = s < 1 ? 0 : Math.min(v.run * weak, 5.5 * s) * tired(v.long * (0.6 + 0.6 * weak)) * (run > reach ? 0.75 : 1);
      if (s > 8 && vh < w.run * 0.45 && gap > 4) break;
      (gap -= vh - vp), (run += vp);
      // (at the last moment it throws itself round, and as often as not that is that)
      if (gap < 2.5) { if (r() < 0.2 - 0.04 * Math.max(0, v.big - w.big)) { caught = true; break; } if (++turns > 1) break; gap += 8 + 10 * r(); }
    }
    const l = Math.min(run, reach), ex = p.x + Math.sin(best) * l, ez = p.z + Math.cos(best) * l, end = began + s / 3600;
    meet(g.kind === "eagle" ? "from the air" : "hunt", caught ? "caught" : "missed", g.kind === "eagle" || (w.big < 2 && v.big < 2) ? "small" : size, p.x + Math.sin(best) * l * 0.4, p.z + Math.cos(best) * l * 0.4, began + s / 7200, best);
    // (the herd goes on some way, and stands and looks back)
    const on = Math.min(reach, l + 80), hx = p.x + Math.sin(best) * on, hz = p.z + Math.cos(best) * on;
    p.need[4] = 1;
    be(p, "flee", began, Math.max(s, on / (v.run * 0.8)) / 3600 + 0.02, [[hx, hz]], Math.min(v.run * 0.9, Math.max(3, on / Math.max(4, s))));
    p.after = began;
    // (whoever hunts runs there too: at the next minute it is where the hunt ended)
    g.goes.push([ex, ez]), (g.until = end), (g.pace = Math.max(g.pace, (d0 - d + l) / Math.max(1, t + s)));
    // others see it, and go too
    for (const q of round(p, 420)) if (!q.way.hunts && q !== g && q.need[4] < 0.4 && !q.way.tame && q.way.big < 5 && r() < 0.7) { q.need[4] = 0.8; const to = seek(q, 120, 380, (_, x, z) => Math.max(0, Math.hypot(x - p.x, z - p.z) - Math.hypot(q.x - p.x, q.z - p.z) + 60)); if (to) (q.after = began), be(q, "flee", began, 0.06, [to], q.way.run * 0.7), note(q, hour); }
    done(g, p, caught, end, ex, ez);
  }
  /** After it: they eat, or they lie down with their tongues out. */
  function done(g: Live, p: Live, caught: boolean, end: number, x: number, z: number) {
    g.need[3] = Math.min(1, g.need[3] + 0.35);
    if (!caught) return void (g.fed = end + 0.5 + 0.7 * r());
    g.fed = end + 6;
    if (p.n > 1) { const k = p.of.findIndex((q) => q[1] > (p.of.length > 1 ? 1 : 0)); p.of = p.of.map((q, i) => [q[0], q[1] - (i === (k < 0 ? 0 : k) ? 1 : 0)]), p.n--; } else p.gone = true;
    // (the meal, a little later; and in the hot lands what comes to it from the sky)
    g.meal = end + 0.03;
    tell(end + 0.25, x, z, [g], "at the kill", "fed", "middle", g.face);
    const zone = BIOMES[R.biome[Math.max(0, cellOf(R, x, z))]]?.zone;
    if (g.way.big > 1 && (zone === ZONE.SAVANNA || zone === ZONE.DESERT || zone === ZONE.STEPPE || zone === ZONE.MEDITERRANEAN)) tell(end + 0.7, x, z, [g], "vultures", "quarrel", "middle", g.face, { cast: [["vulture", 5 + Math.floor(7 * r())]], awaits: AWAITS.has("vulture") });
  }
}
/** What each kind does by itself. */
const DOING: Record<string, Does[]> = {};
for (const D of DOES) for (const k of D.of) (DOING[k] ??= []).push(D);
