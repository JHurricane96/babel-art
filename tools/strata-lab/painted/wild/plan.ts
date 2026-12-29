// A day's animals from its land and its road, all of it: the land as they know it (range.ts), the day lived (day.ts), and what the road will see of it (scout.ts). For the day's file (../worlds.mjs through ../worker.ts, `wild`) and for whoever asks in Node.
import { BIOMES } from "../../../../engine/strata/biomes";
import { pointAt } from "../../vista/journey";
import { type LandData, biomeAt } from "../../vista/land";
import { daylight } from "../day";
import { type Road, dayOf } from "../road";
import { type Hours, type Lived, live, weatherOf } from "./day";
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
export interface Wild { range: Range; hours: Hours; life: Lived; scouted: Scouted; /** Seconds for the land, the life and the scout. */ took: [number, number, number] }
/** The land asked must be that day's (`setLand`, `shaped`). */
export function wild(land: LandData, R: Road, long: number, more: { busy?: number; bodies?: boolean } = {}): Wild {
  const end = R.at[R.at.length - 1], at = (s: number) => pointAt(R.way, R.at, s), t0 = performance.now(), G = range(at, end), t1 = performance.now(), H = hours(land, R, long), life = live(G, H, weatherOf(land.seed, H, end, (s) => biomeAt(...at(s))), land.seed, more.busy), t2 = performance.now(), scouted = scout(G, H, life, land.seed, more);
  return { range: G, hours: H, life, scouted, took: [t1 - t0, t2 - t1, performance.now() - t2].map((t) => t / 1000) as Wild["took"] };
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
