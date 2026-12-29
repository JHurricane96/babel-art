// A day's animals from its land and its road, all of it: the land as they know it (range.ts), the day lived (day.ts), and what the road will see of it (scout.ts). For the day's file (../worlds.mjs through ../worker.ts, `wild`) and for whoever asks in Node.
import { BIOMES } from "../../../../engine/strata/biomes";
import { pointAt } from "../../vista/journey";
import { type LandData, biomeAt } from "../../vista/land";
import { daylight } from "../day";
import { regionOf } from "../regions";
import { type Road, dayOf, shut, unshut } from "../road";
import { type Clock, type Hours, type Land, type Lived, clock, live, weatherOf } from "./day";
import type { Life, Planned } from "./kinds";
import { type Range, cellOf, range } from "./range";
import { type Scouted, scout } from "./scout";

/** At which hour one is at which metre of the road, as the page has it (main.ts, `light1.at(at / DAY())`); `long`: how long the day's walk is (`DAY`, m). */
export function hours(land: LandData, R: Road, long: number): Hours {
  const end = R.at[R.at.length - 1], light = daylight(land.seed, land.biome.includes(BIOMES.findIndex((b) => b.name === "Flooded forest"))), STEP = 50,
    tab = Array.from({ length: Math.ceil(end / STEP) + 1 }, (_, i) => light.at(dayOf(R, Math.min(end, i * STEP)) / long).hour), last = tab.length - 1;
  return {
    storm: light.storm,
    hour: (s) => { const u = Math.max(0, Math.min(last, s / STEP)), i = Math.min(last - 1, Math.floor(u)); return tab[i] + (tab[i + 1] - tab[i]) * (u - i); },
    at: (h) => { let a = 0, b = last; while (b - a > 1) { const m = (a + b) >> 1; tab[m] <= h ? (a = m) : (b = m); } return Math.max(0, Math.min(end, STEP * (a + Math.max(0, Math.min(1, (h - tab[a]) / Math.max(1e-6, tab[b] - tab[a])))))); },
  };
}
/** The lands along the road, each from the very metre where it begins. (Two lands lie in each other's edge in patches. All of the patches are found, and the shortest goes to the longer of its neighbours, until none is under 400 m: so the borders hang on the land alone and not on where along the road one asked.) */
export function landsOf(at: (s: number) => [number, number], end: number): Land[] {
  const region = (s: number) => regionOf(biomeAt(...at(s))), l: { region: number; from: number }[] = [{ region: region(0), from: 0 }], seen = new Map<number, number>();
  for (let s = 4; s < end; s += 4) {
    const now = region(s); if (now < 0 || now === l[l.length - 1].region) continue;
    let a = s - 4, b = s; while (b - a > 1e-6) { const m = (a + b) / 2; region(m) === now ? (b = m) : (a = m); }
    l.push({ region: now, from: b });
  }
  const long = (i: number) => (l[i] ? (l[i + 1]?.from ?? end) - l[i].from : -1);
  while (l.length > 1) {
    let i = 0; for (let k = 1; k < l.length; k++) if (long(k) < long(i)) i = k;
    if (long(i) >= 400) break;
    if (i === 0 || long(i + 1) > long(i - 1)) (l[i + 1].from = l[i].from), l.splice(i, 1);
    else l.splice(i, 1);
    // (and what it lay between may be one land now)
    for (let k = l.length - 1; k > 0; k--) if (l[k].region === l[k - 1].region) l.splice(k, 1);
  }
  return l.map((q, i) => { const n = seen.get(q.region) ?? 0; seen.set(q.region, n + 1); return { from: q.from, to: l[i + 1]?.from ?? end, name: q.region + 100 * n }; });
}
export interface Wild { range: Range; hours: Hours; /** By our hours, as the page and the checks ask for it. */ life: Lived; scouted: Scouted; /** Seconds for the land, the life and the scout. */ took: [number, number, number] }
/** The land asked must be that day's (`setLand`, `shaped`). (The road as the day's file has it, to a sixteenth of a metre: so the day is the same whoever asks.) */
export function wild(land: LandData, road: Road, long: number, more: { busy?: number; bodies?: boolean } = {}): Wild {
  const R = unshut(shut(road));
  return wildAt((s) => pointAt(R.way, R.at, s), R.at[R.at.length - 1], hours(land, R, long), land.seed, more);
}
/** The same for any road. */
export function wildAt(at: (s: number) => [number, number], end: number, H: Hours, seed: number, more: { busy?: number; bodies?: boolean; /** For a check: something is different there. */ change?: (R: Range) => void } = {}): Wild {
  const t0 = performance.now(), lands = landsOf(at, end), C = clock(H, lands), G = range(at, end, undefined, lands.map((l) => l.from)), t1 = (more.change?.(G), performance.now()), life = live(G, C, weatherOf(seed, C, (s) => biomeAt(...at(s))), seed, more), t2 = performance.now(), scouted = scout(G, C, life, seed, more);
  return { range: G, hours: H, life: ours(life, C, H), scouted, took: [t1 - t0, t2 - t1, performance.now() - t2].map((t) => t / 1000) as Wild["took"] };
}
/** The life by our hours, and no longer by the animals'. */
function ours(life: Lived, C: Clock, H: Hours): Lived {
  const by = life.homes.map((s) => H.hour(s) - C.hour(s));
  return {
    ...life, weather: life.weather.map((w) => { const s = (w.s[0] + w.s[1]) / 2, d = H.hour(s) - C.hour(s); return { ...w, from: w.from + d, to: w.to + d }; }),
    meets: life.meets.map((m) => ({ ...m, hour: m.hour + by[m.who[0]] })), groups: life.groups.map((g, i) => ({ ...g, track: g.track.map((q) => ({ ...q, hour: q.hour + by[i] })) })),
  };
}
/** Of the life what the page can use: the groups that are within sight at the hour we are there, for as long as that; places in whole metres. */
export function shown(w: Wild, wide = 1300, late = 0.6): { scenes: Planned[]; life: Life } {
  const { range: R, hours: H, life } = w, groups: Life["groups"] = [];
  for (const g of life.groups) {
    // (it may come by twice, or pass from one piece of the road to the next: all of the hours at which it is near where we are)
    const near = g.track.map((q) => { const s = H.at(q.hour), [x, z] = R.at(s), c = cellOf(R, q.x, q.z); return Math.hypot(q.x - x, q.z - z) < wide || (c >= 0 && R.off[c] < wide && Math.abs(H.hour(R.near[c]) - q.hour) < late); });
    const a = near.indexOf(true), b = near.lastIndexOf(true);
    if (a < 0) continue;
    groups.push({ id: g.id, of: g.of, track: g.track.slice(Math.max(0, a - 1), b + 2).map((q) => ({ hour: Math.round(q.hour * 1000) / 1000, x: Math.round(q.x), z: Math.round(q.z), doing: q.doing, needs: q.needs.map((v) => Math.round(v * 10) / 10) as typeof q.needs })) });
  }
  return { scenes: w.scouted.planned, life: { day: life.day, groups, weather: life.weather, meets: [] } };
}
