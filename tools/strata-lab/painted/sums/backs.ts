// @ts-nocheck (runs in Node, whose types this project does not have)
// How much of a day does one walk back the way one came? The whole road, metre by metre: a metre counts if one was within BESIDE m of it before, at least AGO m of road ago and at most LONG, and went the other way there.
// (The owner, 2026-12-25: "sometimes we go into a dead end and backtrack. Backtracking feels weird and uninteresting as we see the same thing for too long.") What goes out and back by design, a climb or a lookout, is told
// by itself. `walk.mjs backs` runs it.
import { pointAt } from "../../vista/journey";
import { BIOMES } from "../../../../engine/strata/biomes";
import { biomeAt, onTop } from "../../vista/land";
import { dayOf, metreOf } from "../road";
import { openDay } from "./opened";
const BESIDE = 45, AGO = 50, LONG = 4000, STEP = 4, CELL = 50;
export function backs(file) {
  const { road: R, spots } = openDay(file), /* (as far as one can walk: the bar's end) */ end = Math.min(R.at[R.at.length - 1], metreOf(R, spots[spots.length - 1].at + 2000)), n = Math.floor(end / STEP), P = Array.from({ length: n }, (_, i) => pointAt(R.way, R.at, i * STEP)),
    // (which way one goes, over some 24 m)
    dir = P.map((_, i) => { const [ax, az] = P[Math.max(0, i - 3)], [bx, bz] = P[Math.min(n - 1, i + 3)], l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; }), cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 1e5 + Math.floor(z / CELL), found = [];
  let on;
  for (let i = 0; i < n; i++) {
    const [x, z] = P[i], [u, v] = dir[i]; let hit;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of cells.get(key(x + a * CELL, z + b * CELL)) ?? []) { const ago = (i - k) * STEP; if (ago < AGO || ago > LONG || Math.hypot(P[k][0] - x, P[k][1] - z) > BESIDE || dir[k][0] * u + dir[k][1] * v > -0.5) continue; if (hit === undefined || k > hit) hit = k; }
    if (hit !== undefined) { if (on && i - on.b <= 8) (on.b = i), (on.k = hit), on.n++; else found.push((on = { a: i, b: i, n: 1, from: hit, k: hit })); }
    const c = key(x, z); cells.has(c) ? cells.get(c).push(i) : cells.set(c, [i]);
  }
  return { km: end / 1000, day: dayOf(R, end) / 1000, found: found.map((f) => { const m = f.a * STEP, [x, z] = pointAt(R.way, R.at, m), c = (R.climbs ?? []).some((c) => f.b * STEP > c.from - 30 && m < c.to + 30); return { way: m / 1000, day: dayOf(R, m) / 1000, back: f.n * STEP, deep: ((f.b - f.k) * STEP) / 2, wide: Math.min(...Array.from({ length: f.b - f.a + 1 }, (_, q) => Math.hypot(P[f.a + q][0] - P[Math.max(0, f.from - q)][0], P[f.a + q][1] - P[Math.max(0, f.from - q)][1]))), land: BIOMES[onTop(() => biomeAt(x, z))]?.name, meant: c }; }).filter((f) => f.back >= 24) };
}
