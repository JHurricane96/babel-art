// @ts-nocheck (runs in Node, whose types this project does not have)
// The three along the road of a whole day, on its own ground: 14 s every so many metres, or at both ends and in the middle of everything the road goes over. Does a knee or do the hips jump, does a standing foot hang over the ground or in it?
//   npx tsx motion/steer/day.ts DAY.bin [part=0] [parts=1] [m/s=1.35] [metres between=1500, 0: only bridges and trunks]      (DAY.bin: `node worlds.mjs /tmp/painted-worlds --from=20261226 --days=1`; LANDS=new for the new countries)
// Not here: rice banks and steps, which only the page lays (works.ts).
import { pointAt } from "../../../vista/journey";
import { G, ground, onTop } from "../../../vista/land";
import { onStones, roomOn, treads } from "../../decks";
import { Party } from "../../party";
import { openDay } from "../../sums/opened";
const { road: R } = openDay(process.argv[2]) as any, [part = 0, parts = 1, v = 1.35, gap = 1500] = process.argv.slice(3).map(Number); R.decks = R.decks?.map(onStones); const all = R.at[R.at.length - 1], onWay = (s: number) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), kept = new Map<number, number>(),
  at = (i: number, j: number) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) kept.set(k, (h = Math.max(onTop(() => ground(i * 2, j * 2)), G.level))); return h; }, H = (x: number, z: number) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, w = z / 2 - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w; }, tread = (x: number, z: number) => treads(R, x, z, H(x, z));
const asked = { narrow: (s: number) => roomOn(R, s), rope: () => 0, stones: () => undefined, tread } as any, D = 1 / 60, T0 = performance.now(), found: { km: number; what: string; x: number }[] = []; let n = 0;
const spots = gap ? Array.from({ length: Math.floor((all - 260) / gap) }, (_, i) => 60 + i * gap) : (R.decks ?? []).filter((d) => d.kind !== "stones").flatMap((d) => [d.from - 24, d.mid - 20, d.to - 26]);
for (const s0 of spots.filter((_, i) => i % parts === part)) { if (performance.now() - T0 > 85000) break;
  const p = new Party(onWay); let us = s0, t = 0; const seen: number[][][] = [[], [], []];
  for (; t < 14; t += D) { us += v * D; p.step(t, D, us, v, all, asked); if (t < 6) continue;
    p.all.forEach((o, i) => { const q = o.w.pose(t), W = o.w as any, A = [...q.told.knee, (q.at[1] + q.pelvis.p[1]) * 100], h = seen[i]; h.push(A); if (h.length > 4) h.shift(); const km = (o.g.s * o.size) / 1000; if (h.length === 4) A.forEach((_, k) => { const x = Math.abs(h[3][k] - 3 * h[2][k] + 3 * h[1][k] - h[0][k]); if (x > (k < 2 ? 45 : 2.5)) found.push({ km, what: k < 2 ? "knee" : "hips", x }); });
      const c = Math.cos(q.yaw), z = Math.sin(q.yaw); for (const f of [0, 1] as const) if (W.shown.stood[f] > 0.999) { const F = q.foot[f].p, y = q.at[1] + F[1], g = W.m.ground(q.at[0] + z * F[0] + c * F[2], q.at[2] + c * F[0] - z * F[2]), x = (y - g - 0.08) * 100; if (x > 12 || x < -2) found.push({ km, what: x > 0 ? "foot high" : "foot low", x }); } }); }
  n++; }
const best = new Map<string, { km: number; what: string; x: number }>(); for (const f of found) { const k = `${f.what} ${f.km.toFixed(1)}`, b = best.get(k); if (!b || Math.abs(f.x) > Math.abs(b.x)) best.set(k, f); }
console.log(`${n} places of 14 s at ${v} m/s`, [...best.values()].sort((a, b) => Math.abs(b.x) / (b.what === "knee" ? 45 : b.what === "hips" ? 2.5 : 12) - Math.abs(a.x) / (a.what === "knee" ? 45 : a.what === "hips" ? 2.5 : 12)).slice(0, 8).map((f) => `${f.what} ${f.x.toFixed(1)} at ${f.km.toFixed(3)}`).join("; ") || "nothing stands out");
