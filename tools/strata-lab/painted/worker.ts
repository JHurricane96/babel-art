// The painted page's worker: makes the day's world and land, finds its places, and builds bands of the grids (as Vista's
// does, ../vista/worker.ts), with few trees left of the many Vista grows.
import { generateWorld } from "../../../engine/strata/world2d";
import { TREE_KINDS, hash2 } from "../vista/common";
import { buildBand } from "../vista/grids";
import { type Journey, planJourney, pointAt, refine } from "../vista/journey";
import { landFromWorld, setLand, shaped } from "../vista/land";
import { begin, spot, spots } from "./survey";
import { landsIn, native } from "./lands";
import { lowIn } from "./low";
import { pack, settled, unpack } from "./pack";
import { posesOf } from "./poses";
import { countries as laid, shapeOf, withTables } from "./regions";
import { type Rough, roughBand } from "./rough";
import { countries, show } from "./show";
import { site } from "./sites";
import { grown } from "./trees";
import { WADE, coarser } from "./wade";

/** Of Vista's trees, how many stand here: few, so that each is seen (the owner: "like 10x" fewer). They keep together: a wood
 * is where many of its cells keep theirs, with clearings, not an even thinning. */
export const keeps = (x: number, z: number, wood: number) => {
  const c = Math.floor(x / 2),
    r = Math.floor(z / 2);
  return hash2(c, r, 77) < (wood ? 0.1 : 0.3);
};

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
      L = settled(job.regions ? laid(w) : landFromWorld(w));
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
      coarseAt = [0, ...j.coarseAt.slice(k).map((s) => s - from)];
    post({ coarse, coarseAt, from, spots: job.spots ?? spots((s) => pointAt(coarse, coarseAt, s), Math.min(job.km * 1000, all - from)) });
  } else if (job.type === "spot") {
    post({ spot: spot((s) => pointAt(job.coarse, job.coarseAt, s), job.at) });
  } else if (job.type === "show") {
    post({ shown: show({ coarse: job.coarse, coarseAt: job.coarseAt, stops: [] } as Journey, job.total, job.wanted, job.after) });
  } else if (job.type === "countries") {
    post(countries({ coarse: job.coarse, coarseAt: job.coarseAt, stops: [] } as Journey, job.total, job.wants));
  } else if (job.type === "way") {
    // the walk on from a point, in full detail, as far as `to` metres along the day's way
    const j = { coarse: job.coarse, coarseAt: job.coarseAt, stops: [] } as Journey;
    post({ way: refine(j, job.x, job.z, job.to, 0.45) ?? refine(j, job.x, job.z, job.to, 0.45, true) });
  } else if (job.type === "band") {
    const way: [number, number][] = job.way ?? [],
      // (`rough`: a first land, exact only round a place, where alone anything stands on it: rough.ts)
      o1: Rough | undefined = job.rough,
      by = (l: ArrayLike<number>): number[] => {
        if (!o1) return l as number[];
        const out: number[] = [];
        for (let i = 0; i < l.length; i += 6) if (Math.abs(l[i] - o1.x) < o1.r - 4 && Math.abs(l[i + 2] - o1.z) < o1.r - 4) for (let e = 0; e < 6; e++) out.push(l[i + e]);
        return out;
      },
      b = o1 ? roughBand(job.gi, job.r0, job.r1, job.spec, way, WADE, o1) : buildBand(job.gi, job.r0, job.r1, job.spec, way, WADE, undefined, job.sketch),
      few: number[] = [],
      T = b.trees;
    if (T)
      for (let i = 0; i < T.length; i += 6) {
        const at = (Math.round((T[i + 2] - job.spec.z0) / job.spec.cell) - job.r0) * job.spec.n + Math.round((T[i] - job.spec.x0) / job.spec.cell);
        if (!keeps(T[i], T[i + 2], b.nrm[at * 4 + 3] ?? 0) || !clear(way, T[i], T[i + 2], 4.5 + (T[i + 4] === WILLOW ? 0.85 : 0.52) * T[i + 3])) continue;
        const o = native(b.kind[at * 2 + 1] ?? 255, T[i + 4], T[i], T[i + 2]);
        few.push(T[i], T[i + 1], T[i + 2], o.h ? o.h[0] + (o.h[1] - o.h[0]) * hash2(Math.floor(T[i]), Math.floor(T[i + 2]), 343) : T[i + 3], o.kind, T[i + 5]);
      }
    const far = (x: number, z: number, r: number) => clear(way, x, z, r),
      own = job.gi ? undefined : landsIn(job.spec, job.r0, job.r1, b.h, b.kind, b.nrm, WADE, far);
    for (const v of own?.tall ?? []) few.push(v);
    b.trees = T && Float32Array.from(by(few));
    const low = job.gi ? undefined : Float32Array.from([...by(lowIn(job.spec, job.r0, job.r1, b.h, b.kind, b.nrm, WADE, far, o1 && Math.min(820, o1.r + 64 * job.spec.cell))), ...by(own!.low)]);
    post({ band: { ...b, low, off: job.gi < 2 ? coarser(b.h, job.spec.n, job.across ? job.spec.cell : 0) : undefined } }, [b.h.buffer, b.nrm.buffer, b.kind.buffer, b.road.buffer, ...(b.trees ? [b.trees.buffer] : []), ...(low ? [low.buffer] : [])]);
  } else if (job.type === "site") {
    const o = site(job.way, job.seed, job.kind, false, job.nth);
    post({ site: o }, o ? [o.near, o.far, ...o.turns.map((t) => t.built)].flatMap((b) => [b.pos.buffer, b.nor.buffer, b.col.buffer, b.more.buffer, b.idx.buffer]) : []);
  } else if (job.type === "beast") {
    const b = posesOf(job.kind, job.detail);
    post({ beast: b }, [b.p.buffer, b.f.buffer, b.pos.buffer, b.col.buffer, b.flow.buffer, b.idx.buffer]);
  } else if (job.type === "tree") {
    const m = grown(job.kind, job.seed, job.lod);
    post({ tree: m }, [m.pos.buffer, m.nor.buffer, m.col.buffer, m.more.buffer, m.idx.buffer, ...(m.to ? [m.to.buffer, m.toNor!.buffer, m.toCol!.buffer] : [])]);
  }
}
