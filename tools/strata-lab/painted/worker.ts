// The painted page's worker: makes the day's world and land, finds its places, and builds bands of the grids (as Vista's
// does, ../vista/worker.ts), with few trees left of the many Vista grows.
import { generateWorld } from "../../../engine/strata/world2d";
import { hash2 } from "../vista/common";
import { buildBand } from "../vista/grids";
import { planJourney, pointAt } from "../vista/journey";
import { landFromWorld, setLand } from "../vista/land";
import { spots } from "./survey";
import { grown } from "./trees";

/** Of Vista's trees, how many stand here: few, so that each is seen (the owner: "like 10x" fewer). They keep together: a wood
 * is where many of its cells keep theirs, with clearings, not an even thinning. */
export const keeps = (x: number, z: number, wood: number) => {
  const c = Math.floor(x / 2),
    r = Math.floor(z / 2);
  return hash2(c, r, 77) < (wood ? 0.1 : 0.3);
};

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
    post({ ok: true });
  } else if (job.type === "world") {
    const L = landFromWorld(generateWorld(job.seed, { n: job.n, progress: (f) => post({ progress: f }) }));
    setLand(L);
    post({ land: L });
  } else if (job.type === "places") {
    const j = planJourney(job.land);
    post({ spots: spots((s) => pointAt(j.coarse, j.coarseAt, s), Math.min(job.km * 1000, j.coarseAt[j.coarseAt.length - 1])) });
  } else if (job.type === "band") {
    const b = buildBand(job.gi, job.r0, job.r1, job.spec, []),
      few: number[] = [],
      T = b.trees;
    if (T) for (let i = 0; i < T.length; i += 6) if (keeps(T[i], T[i + 2], b.nrm[(Math.round((T[i + 2] - job.spec.z0) / job.spec.cell) - job.r0) * job.spec.n * 4 + Math.round((T[i] - job.spec.x0) / job.spec.cell) * 4 + 3] ?? 0)) few.push(...T.subarray(i, i + 6));
    b.trees = T && Float32Array.from(few);
    post({ band: b }, [b.h.buffer, b.nrm.buffer, b.kind.buffer, b.road.buffer, ...(b.trees ? [b.trees.buffer] : [])]);
  } else if (job.type === "tree") {
    const m = grown(job.kind, job.seed, job.lod);
    post({ tree: m }, [m.pos.buffer, m.nor.buffer, m.col.buffer, m.more.buffer, m.idx.buffer]);
  }
}
