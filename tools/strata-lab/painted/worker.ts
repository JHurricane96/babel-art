// The painted page's worker: makes the day's world and land, finds its places, and builds bands of the grids (as Vista's
// does, ../vista/worker.ts), with few trees left of the many Vista grows.
import { generateWorld } from "../../../engine/strata/world2d";
import { BIOMES } from "../../../engine/strata/biomes";
import { KIND, TREE_KINDS, hash2 } from "../vista/common";
import { rimIn } from "./rims";
import { buildBand } from "../vista/grids";
import { type Journey, planJourney, pointAt } from "../vista/journey";
import { ALOFT } from "../vista/aloft";
import { biomeAt, land, landFromWorld, onTop, setLand, shaped, tops } from "../vista/land";
import { grove } from "./groves";
import { aloftAt, roomAloft } from "./island";
import { type Spot, begin, spot, spots } from "./survey";
import { landsIn, native } from "./lands";
import { shown, wild } from "./wild/plan";
import { lowIn } from "./low";
import { pack, settled, unpack } from "./pack";
import { climbs } from "./climb";
import { eased } from "./eased";
import { type Road, dams, dayOf, firstTo, gorge, plots, road, spur } from "./road";
import { sewn } from "./motion/cloth";
import { posesOf } from "./poses";
import { REGIONS, countries as laid, placed, shapeOf, withTables } from "./regions";
import { LONG } from "./newlands";
import { countries, show } from "./show";
import { WAITING, site } from "./sites";
import { lasting, plainerOf } from "./plainer";
import { grown } from "./trees";
import { WADE, coarser, farther } from "./wade";
import { filler } from "../concept/stage/stormfill";
import { SHAPE } from "./squallshape";

/** The wood in the ravine before the glowing caves: a thick one, unlike all others. */
const DEEP = BIOMES.findIndex((b) => b.name === "Cavern woods");
/** Of Vista's trees, how many stand here: few, so that each is seen (the owner: "like 10x" fewer). They keep together: a wood
 * is where many of its cells keep theirs, with clearings, not an even thinning. */
export const keeps = (x: number, z: number, wood: number, more = 1) => {
  const c = Math.floor(x / 2),
    r = Math.floor(z / 2);
  return hash2(c, r, 77) < (wood ? 0.1 : 0.3) * more;
};

let cloud: { key: string; fill: (t: number) => Uint8Array } | undefined;
/** The land under floating islands, as far as it matters how rough it is: straight across from one side to the other, row by row. */
function under(h: Float32Array, aloft: Uint8Array, n: number) {
  const o = h.slice();
  for (let i = 0; i < o.length; i++) {
    if (!aloft[i]) continue;
    const a = i - 1, row = Math.floor(i / n) * n;
    while (i < row + n && aloft[i]) i++;
    const p = a >= row ? h[a] : i < row + n ? h[i] : 0, q = i < row + n ? h[i] : p;
    for (let k = a + 1; k < i; k++) o[k] = p + ((q - p) * (k - a)) / (i - a);
  }
  return o;
}
/** (Its crown hangs to the ground, and is coarse from close by.) */
const WILLOW = TREE_KINDS.findIndex((t) => t.name === "willow");
/** Whether no point of the way comes within `r` metres: nobody walks through a tree's crown. */
function clear(way: [number, number][], x: number, z: number, r: number) {
  for (let i = 0; i + 1 < way.length; i++) {
    const [ax, az] = way[i],
      vx = way[i + 1][0] - ax,
      vz = way[i + 1][1] - az;
    if (Math.abs(ax - x) > r + 20 || Math.abs(az - z) > r + 20) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
    if (Math.hypot(ax + vx * t - x, az + vz * t - z) < r) return false;
  }
  return true;
}

// (no name where the worlds of the days to come are made: worlds.mjs)
for (const k of (self.name ?? "").split(",")) WAITING.delete(k);
self.onmessage = (e: MessageEvent) => {
  try {
    work(e.data);
  } catch (err) {
    (self as any).postMessage({ error: (err as Error)?.stack ?? String(err), job: { ...e.data, data: undefined } });
  }
};
function work(job: any) {
  const post = (m: unknown, t: Transferable[] = []) => (self as any).postMessage(m, t);
  if (job.type === "land") {
    setLand(job.data);
    shaped(job.data.region && shapeOf(job.data, job.data.region));
    post({ ok: true });
  } else if (job.type === "world") {
    const w = generateWorld(job.seed, { n: job.n, progress: (f) => post({ progress: f }) }),
      L = settled(job.regions ? laid(w, job.trial || false) : landFromWorld(w));
    setLand(L);
    if (L.region) withTables(L, L.region);
    post({ land: L });
  } else if (job.type === "day") {
    // (one that was packed, by worlds.mjs)
    const d = unpack(job.bytes);
    setLand(d.land);
    if (d.land.region) withTables(d.land, d.land.region);
    post(d);
  } else if (job.type === "pack") {
    const bytes = pack(job.day);
    post({ bytes }, [bytes.buffer]);
  } else if (job.type === "places") {
    // (the way of a land in countries was chosen with it; `spots`: they are known)
    const j = (job.land.route ? { ...job.land.route, stops: [] } : planJourney(job.land)) as Journey,
      all = j.coarseAt[j.coarseAt.length - 1],
      from = job.from ?? job.land.route?.from ?? begin((s) => pointAt(j.coarse, j.coarseAt, s), all, job.km * 1000),
      // (the journey from there on)
      k = Math.max(1, j.coarseAt.findIndex((s) => s > from)),
      coarse = [pointAt(j.coarse, j.coarseAt, from), ...j.coarse.slice(k)] as [number, number][],
      coarseAt = [0, ...j.coarseAt.slice(k).map((s) => s - from)],
      // (a trial day ends where the last of its countries does; and one that is laid along the way ends with what is laid there, some 300 m on: the page goes 2 km beyond the last place. The islands were followed by 7 km of
      // bare country, 2026-12-25)
      parts = job.land.route?.parts,
      last = parts && placed(REGIONS[parts[parts.length - 1].region].name, LONG, 0),
      done = last ? coarseAt.reduce((a, s, i) => (Math.hypot(coarse[i][0] - last.x, coarse[i][1] - last.z) < a[0] ? [Math.hypot(coarse[i][0] - last.x, coarse[i][1] - last.z), s] : a), [1e9, 1e9])[1] - 1700 : 1e9;
    const point = (s: number) => pointAt(coarse, coarseAt, s) as [number, number],
      // (the day ends where its last country does. It ended 2 km beyond the last place that was found, and places were looked for as far as 40 km only: with the new countries, which are twice as long, a day has 43, and the last one or two of them were cut off.
      // On 27 December 2026 that was the whole of the flooded forest and of the golden plains)
      ends = parts ? Math.min(all - from, parts[parts.length - 1].to, done + 2000) : 0,
      chosen = (): Spot[] => {
        const l = spots(point, Math.min(job.km * 1000, all - from, parts ? parts[parts.length - 1].to : 1e9, done));
        // (and each of the long ones has a place on the bar, also one without a grand view, such as a wood in the water: the best of its middle half)
        parts?.forEach((q: { to: number }, i: number) => {
          const a = i ? parts[i - 1].to : 0, long = Math.min(q.to, ends) - a;
          if (long < 4000 || l.some((o) => o.at > a && o.at < q.to)) return;
          const all: Spot[] = []; for (let s = a + long / 4; s < a + (3 * long) / 4; s += 200) all.push(spot(point, s));
          l.push(all.reduce((o, p) => (p.score > o.score ? p : o)));
        });
        return l.sort((a, b) => a.at - b.at);
      };
    post({ coarse, coarseAt, from, ends, spots: job.spots ?? onTop(chosen) });
  } else if (job.type === "spot") {
    post({ spot: onTop(() => spot((s) => pointAt(job.coarse, job.coarseAt, s), job.at, job.built)) });
  } else if (job.type === "show") {
    post({ shown: show(job.road, job.total, job.wanted, job.after) });
  } else if (job.type === "countries") {
    post(countries({ coarse: job.coarse, coarseAt: job.coarseAt, stops: [] } as Journey, job.total, job.wants));
  } else if (job.type === "road") {
    // the day's way in full detail, and from its places to it; and what is built along it
    post({ road: road({ coarse: job.coarse, coarseAt: job.coarseAt, stops: [] } as Journey, job.total ?? firstTo(job.places, job.coarseAt[job.coarseAt.length - 1]), job.places, land().climbs, land().gorge) });
  } else if (job.type === "climb") {
    // a path up to each high place, for a land that has none yet; and such a place, once the road goes there (worlds.mjs)
    post({ climbs: climbs(job.road) });
  } else if (job.type === "gorge") {
    // a gorge across the road, for the trunk to lie over (worlds.mjs)
    post({ gorge: gorge(job.road, job.places) });
  } else if (job.type === "dams") {
    // a dry bank under the road through the rice (worlds.mjs)
    post({ dams: dams(job.road) });
  } else if (job.type === "eased") {
    // the land under the road, where that is too steep to walk (worlds.mjs)
    post({ eased: eased(job.road, job.places) });
  } else if (job.type === "top") {
    const R = job.road as Road,
      c = R.climbs![job.nth],
      [x, z] = pointAt(R.way, R.at, c.top);
    post({ spot: { at: dayOf(R, c.top), x, z, az: c.az, staged: false, biome: biomeAt(x, z), score: 1, on: c.top }, from: dayOf(R, c.from), to: dayOf(R, c.to) });
  } else if (job.type === "plots") {
    post({ plots: plots(job.road, job.places, job.seed) });
  } else if (job.type === "wild") {
    // (its animals, the whole day of them, and what the road will see: wild/plan.ts)
    const w = wild(job.land, job.road, job.long);
    post({ ...shown(w), took: w.took });
  } else if (job.type === "spur") {
    post({ spur: spur(job.road, job.place) });
  } else if (job.type === "band") {
    const way: [number, number][] = job.way ?? [],
      // (the fine land tells the floating islands' tops, and what grows on them; the others what lies below)
      aloft = <T>(f: () => T) => (job.gi ? f() : onTop(f)),
      b = aloft(() => buildBand(job.gi, job.r0, job.r1, job.spec, way, WADE, undefined, job.sketch)),
      few: number[] = [],
      T = b.trees,
      exact = b.exact;
    delete b.exact;
    if (T)
      for (let i = 0; i < T.length; i += 6) {
        const at = (Math.round((T[i + 2] - job.spec.z0) / job.spec.cell) - job.r0) * job.spec.n + Math.round((T[i] - job.spec.x0) / job.spec.cell);
        // (on a part that is only sketched: as it will be)
        const q = exact?.(at);
        if (!keeps(T[i], T[i + 2], q?.more().woods ?? b.nrm[at * 4 + 3] ?? 0, ((q?.biome ?? b.kind[at * 2 + 1] ?? 255) & (ALOFT - 1)) === DEEP ? 3.4 : 1) || !clear(way, T[i], T[i + 2], 4.5 + (T[i + 4] === WILLOW ? 0.85 : 0.52) * T[i + 3]) || aloftAt(T[i], T[i + 2])) continue;
        const o = native(q?.biome ?? b.kind[at * 2 + 1] ?? 255, T[i + 4], T[i], T[i + 2]);
        few.push(T[i], T[i + 1], T[i + 2], o.h ? o.h[0] + (o.h[1] - o.h[0]) * hash2(Math.floor(T[i]), Math.floor(T[i + 2]), 343) : T[i + 3], o.kind, T[i + 5]);
      }
    const far = (x: number, z: number, r: number) => clear(way, x, z, r) && roomAloft(x, z, 0.4 * r),
      own = job.gi ? undefined : onTop(() => landsIn(job.spec, job.r0, job.r1, b.h, b.kind, b.nrm, WADE, far, exact));
    for (const v of own?.tall ?? []) few.push(v);
    // (what stands on the floating islands goes by their kind, groves.ts)
    if (T) tops().forEach((t, k) => {
      const g = grove(t, k), { x0, z0, cell, n } = job.spec;
      for (let i = 0; i < g.length; i += 6) {
        const c = Math.round((g[i] - x0) / cell), r = Math.round((g[i + 2] - z0) / cell);
        if (r >= job.r0 && r < job.r1 && c >= 0 && c < n) few.push(...g.slice(i, i + 6));
      }
    });
    b.trees = T && Float32Array.from(few);
    const low = job.gi ? undefined : Float32Array.from([...onTop(() => lowIn(job.spec, job.r0, job.r1, b.h, b.kind, b.nrm, WADE, far)), ...own!.low]);
    for (let i = 0, l = b.corners ?? []; i < l.length; i += 4) (b.nrm[l[i] * 4] = l[i + 1]), (b.nrm[l[i] * 4 + 1] = l[i + 2]), (b.kind[l[i] * 2] = l[i + 3]);
    delete b.corners;
    // (how much of its shape is lost with fewer points is asked of the land below: that is what is drawn with fewer)
    const lies = b.aloft ? under(b.h, b.aloft, job.spec.n) : b.h;
    if (b.aloft) for (let i = 0; i < b.aloft.length; i++) if (b.aloft[i]) b.kind[i * 2 + 1] === 255 ? (b.kind[i * 2] |= ALOFT) : (b.kind[i * 2 + 1] |= ALOFT);
    delete b.aloft;
    // (what is planted has asked how deep the water is: from here on a pool's points and the dry ones say how far off its edge is)
    if (b.shore) for (let i = 0; i < b.shore.length; i++) if (b.kind[i * 2 + 1] !== 255 || b.kind[i * 2] === KIND.POOL) b.nrm[i * 4 + 2] = b.shore[i];
    delete b.shore;
    post({ band: { ...b, low, off: job.gi < 2 ? coarser(lies, job.spec.n, job.across ? job.spec.cell : 0) : undefined } }, [b.h.buffer, b.nrm.buffer, b.kind.buffer, b.road.buffer, ...(b.trees ? [b.trees.buffer] : []), ...(low ? [low.buffer] : [])]);
  } else if (job.type === "squall") {
    // (the storm's cells at one second: some tenth of a second's work. What fills them is kept for as long as the sun stands there)
    const t0 = performance.now(),
      key = job.sun.join();
    if (!cloud || cloud.key !== key) cloud = { key, fill: filler(SHAPE, job.sun) };
    const data = cloud.fill(job.t).slice();
    post({ squall: { data, ms: performance.now() - t0 } }, [data.buffer]);
  } else if (job.type === "rim") {
    const rims = job.squares.map(([x0, z0, fine]: [number, number, boolean]) => rimIn(x0, z0, job.size, fine ? 1 : 2, fine));
    post({ rims }, rims.flatMap((r: ReturnType<typeof rimIn>) => (r ? [r.pos.buffer, r.nor.buffer, r.idx.buffer] : [])));
  } else if (job.type === "farther") {
    const world = farther(job.heights, job.spec);
    post({ world }, world.map((o) => o.buffer));
  } else if (job.type === "site") {
    // (a house on a floating island stands on that; the island itself, and a bridge, over the land)
    const make = () => site(job.way, job.seed, job.kind, false, job.nth, job.lane),
      o = /^(isle|ropes|stones)\b/.test(job.kind ?? "") ? make() : onTop(make);
    // (what is seen from kilometres off, once more with fewer triangles: works.ts)
    if (o && lasting(o)) o.plainer = plainerOf(o.near);
    post({ site: o }, o ? [o.near, o.far, ...(o.plainer ?? []).map((p) => p.built), ...o.turns.map((t) => t.built)].flatMap((b) => [b.pos.buffer, b.nor.buffer, b.col.buffer, b.more.buffer, b.idx.buffer]) : []);
  } else if (job.type === "cloth" && !job.parts) post({ ok: true });
  else if (job.type === "cloth") {
    const d = sewn(job);
    post({ sewn: d }, [d.Q.buffer, d.is.buffer, ...d.kept.map((k) => k.P.buffer)] as ArrayBuffer[]);
  } else if (job.type === "beast") {
    const b = posesOf(job.kind, job.detail);
    post({ beast: b }, [b.p.buffer, b.f.buffer, b.pos.buffer, b.col.buffer, b.flow.buffer, b.idx.buffer]);
  } else if (job.type === "tree") {
    const m = grown(job.kind, job.seed, job.lod);
    post({ tree: m }, [m.pos.buffer, m.nor.buffer, m.col.buffer, m.more.buffer, m.idx.buffer, ...(m.to ? [m.to.buffer, m.toNor!.buffer, m.toCol!.buffer] : [])]);
  }
}
