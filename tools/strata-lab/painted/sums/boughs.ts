// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the way, or the eye over it, go through a tree's boughs? By arithmetic, no page: along the whole road of a day the land is worked out as the page does it (worker.ts, "band"), and every tree that stands there is held, by its own points,
// against the path of the eye (4.6 m up) and of whoever walks before it. (The Vista lead, 2026-12-25: the walk went through a bough at 29.01 km of the trial day, its leaves filled half the picture; `touch` looks only at what is built.)
//   npx tsx tools/strata-lab/painted/sums/boughs.ts 20261225 [20261226 ...]      (about a minute a day, in four parts side by side; with LANDS=new the trial day, 20261227)
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TREE_KINDS, hash2 } from "../../vista/common";
import { buildBand } from "../../vista/grids";
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing } from "../decks";
import { roomAloft } from "../island";
import { LAND_NAMES, isBent, landsIn } from "../lands";
import { dayOf } from "../road";
import { grown } from "../trees";
import { WADE } from "../wade";
import { madeDays, openDay } from "./opened";

const PARTS = 4, N = 80, CELL = 2, STEP = 60, NEAR = 0.45;
const part = process.env.PART;
if (part === undefined) {
  const days = process.argv.slice(2), files = await madeDays(days);
  let bad = 0;
  for (const [i, day] of days.entries()) {
    const all = (await Promise.all(Array.from({ length: PARTS }, (_, k) => new Promise((yes, no) => execFile("npx", ["tsx", fileURLToPath(import.meta.url), files[i]], { env: { ...process.env, PART: `${k}` }, maxBuffer: 1e8 }, (e, out) => (e ? no(e) : yes(JSON.parse(out.trim().split("\n").at(-1))))))))) as any[],
      hits = all.flatMap((o) => o.hits).sort((a, b) => a.km - b.km), n = all.reduce((a, o) => a + o.n, 0);
    if (hits.length) bad++;
    console.log(`${hits.length ? "BAD " : "ok  "} ${day}: ${hits.length || "none"} of ${n} trees within 25 m of the road hang${hits.length ? "" : "s"} into it${hits.length ? ` (${Object.entries(hits.reduce((o, h) => ((o[h.of] = (o[h.of] ?? 0) + 1), o), {})).map(([k, v]) => `${k} ${v}`).join(", ")})` : ""}`);
    for (const h of hits.slice(0, process.env.ALL ? 1e9 : 40)) console.log(`     ${h.km.toFixed(2)} km: ${h.what} a ${h.of} of ${h.tall.toFixed(0)} m that stands ${h.off.toFixed(1)} m from the road (${h.points} points of it)`);
  }
  process.exit(bad ? 1 : 0);
}
const { road: R } = openDay(process.argv[2]), end = R.at[R.at.length - 1], far = (way, x, z, r) => {
    for (let i = 0; i + 1 < way.length; i++) {
      const [ax, az] = way[i], vx = way[i + 1][0] - ax, vz = way[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
      if (Math.hypot(ax + vx * t - x, az + vz * t - z) < r) return false;
    }
    return true;
  }, shapes = new Map(), hits = [], seen = new Set();
let n = 0;
const from = Math.floor((end / STEP) * (Number(part) / PARTS)), to = Math.floor((end / STEP) * ((Number(part) + 1) / PARTS));
for (let w = from; w < to; w++) {
  const s = (w + 0.5) * STEP, [cx, cz] = pointAt(R.way, R.at, s), spec = { x0: Math.floor((cx - (N * CELL) / 2) / CELL) * CELL, z0: Math.floor((cz - (N * CELL) / 2) / CELL) * CELL, cell: CELL, n: N },
    way = Array.from({ length: 61 }, (_, i) => pointAt(R.way, R.at, Math.max(0, Math.min(end, s + (i - 30) * 6)))),
    b = onTop(() => buildBand(0, 0, N, spec, way, WADE)),
    T = onTop(() => landsIn(spec, 0, N, b.h, b.kind, b.nrm, WADE, (x, z, r) => far(way, x, z, r) && roomAloft(x, z, 0.4 * r), undefined)).tall,
    path = [];
  for (let m = Math.max(0, s - STEP / 2 - 20); m < Math.min(end, s + STEP / 2 + 20); m += 0.5) { const [x, z] = pointAt(R.way, R.at, m); path.push([m, x, z, footing(R, m, x, z, Math.max(onTop(() => ground(x, z)), G.level))]); }
  for (let i = 0; i < T.length; i += 6) {
    const [x, y, z, size, kind, seed] = T.slice(i, i + 6), key = `${Math.round(x * 10)} ${Math.round(z * 10)}`;
    if (seen.has(key) || kind >= 300 && kind < 400) continue;
    const by = path.filter(([, a, c]) => Math.abs(a - x) < 25 && Math.abs(c - z) < 25), off = Math.min(1e9, ...by.map(([, a, c]) => Math.hypot(a - x, c - z)));
    if (off > 25) continue;
    seen.add(key), n++;
    const id = `${kind} ${seed % 100}`, g = shapes.get(id) ?? shapes.set(id, grown(kind, seed % 100, 0)).get(id), c = Math.floor(x), r = Math.floor(z),
      h = size * (kind >= 400 ? 1 : 0.62 + 0.3 * hash2(c, r, 9)), a = isBent(kind) ? undefined : hash2(c, r, 6) * 6.2832;
    // (those the wind has shaped lie to the ground and are turned by the page's own noise: not looked at here)
    if (a === undefined) continue;
    let eye = 0, legs = 0, at = 0;
    for (let v = 0; v < g.pos.length; v += 3) {
      const Y = g.pos[v + 1] * h + y; if (Y < by[0][3] - 6 || Y > by[0][3] + 12) continue;
      const X = (Math.cos(a) * g.pos[v] + Math.sin(a) * g.pos[v + 2]) * h + x, Z = -(-Math.sin(a) * g.pos[v] + Math.cos(a) * g.pos[v + 2]) * h + z;
      for (const [m, px, pz, py] of by) { const d = Math.hypot(px - X, pz - Z); if (d > 0.9) continue; const up = Y - py; if (Math.hypot(d, up - 4.6) < 0.9) { eye++, (at = m); break; } if (d < NEAR && up > 0.5 && up < 1.9) { legs++, (at = m); break; } }
    }
    if (eye + legs > 2) hits.push({ km: dayOf(R, at) / 1000, what: eye ? "the eye goes through" : "whoever walks goes through", of: LAND_NAMES[kind] ?? TREE_KINDS[kind % 60]?.name ?? `kind ${kind}`, tall: h, off, points: eye + legs });
  }
}
console.log(JSON.stringify({ n, hits }));
