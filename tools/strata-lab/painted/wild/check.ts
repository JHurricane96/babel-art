// @ts-nocheck (runs in Node, whose types this project does not have)
// Is a day of the animals sound? By arithmetic, no page (docs/strata-animals.md, "How it is checked"): the day of a file (worlds.mjs) is lived again, and asked: is nobody in deep water, on a wall, in the sea; is nobody faster than it can run; do most hunts fail; does whoever takes part in something stand where it happens;
// is the road clear when we come by; and of what is planned: is it in the file as it came out here, is there room for it, is it seen, is there enough and not too much, by land.
//   npx tsx tools/strata-lab/painted/wild/check.ts DAY.bin [DAY.bin ...] [--fault=run|water|road|crowd: put a fault in; it has to be found] [--all: also those whose bodies are still to be made] [--dump=FILE: for map.py]      (some 7 s a day)
import { writeFileSync } from "node:fs";
import { BIOMES } from "../../../../engine/strata/biomes";
import { G } from "../../vista/land";
import { pointAt } from "../../vista/journey";
import { openDay } from "../sums/opened";
import { shown, wild } from "./plan";
import { cellOf, ground } from "./range";
import { PLAYS } from "./plays";
import { now } from "./plays.mjs";
import { landAt } from "./scout";
import { WAYS, kindOfName } from "./ways";
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), fault = opt("fault"), files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
let bad = 0;
// (plays.ts is written from the scenes: the scout plans by it)
if (JSON.stringify(PLAYS) !== JSON.stringify(now())) bad++, console.log("  NOT RIGHT  plays.ts is not what the scenes say: npx tsx tools/strata-lab/painted/wild/plays.mjs, and make the days anew");
for (const file of files) {
  const D = openDay(file), R = D.road, end = R.at.at(-1), at = (s) => pointAt(R.way, R.at, s), w = wild(D.land, R, D.long, { bodies: process.argv.includes("--all") }), { life, range: M, hours: H } = w, P = w.scouted.planned, say = [], no = (what, l) => l.length && (bad++, say.push(`  NOT RIGHT  ${what}: ${l.length}, as ${l.slice(0, 3).join("; ")}`));
  console.log(`${file.split("/").pop()}: ${(end / 1000).toFixed(1)} km, ${H.hour(0).toFixed(1)} to ${H.hour(end).toFixed(1)} h; ${life.groups.length} groups, ${life.meets.length} things came about; land ${w.took[0].toFixed(1)} s, life ${w.took[1].toFixed(1)} s, scout ${w.took[2].toFixed(1)} s; ${life.weather.map((q) => `${q.is} ${q.from.toFixed(1)}-${q.to.toFixed(1)} h`).join(", ")}`);
  // -- the faults that must be found
  if (fault === "run") { const g = life.groups.find((g) => g.track.length > 9); g.track[5].x += 9000; }
  if (fault === "water") for (const g of life.groups) if (["hare", "sheep", "gazelle"].includes(g.of[0][0])) { const c = M.is.findIndex((v, i) => v === 2 && M.off[i] < 600 && M.deep[i] > 2); g.track.forEach((q) => ((q.x = M.x0 + ((c % M.w) + 0.5) * 40), (q.z = M.z0 + (Math.floor(c / M.w) + 0.5) * 40))); }
  if (fault === "road") for (const g of life.groups.slice(0, 40)) { const c = cellOf(M, g.track[0].x, g.track[0].z), [x, z] = at(M.near[c]); g.track = g.track.map((q) => ({ ...q, x, z })); }
  if (fault === "crowd") P.push(...P.slice(0, 60).map((p) => ({ ...p, s: p.s + 20 }))), P.sort((a, b) => a.s - b.s);
  // -- the life
  const fast = [], wet = [], wall = [], lane = [], who = (l, g) => l.filter((q) => q.g === g).length;
  for (const g of life.groups) {
    const kind = kindOfName(g.of[0][0]), W = WAYS[kind];
    g.track.forEach((q, i) => {
      const n = g.track[i + 1], c = cellOf(M, q.x, q.z), what = `${g.of[0][0]} ${g.id} at ${q.hour.toFixed(2)} h`;
      if (n) { const d = Math.hypot(n.x - q.x, n.z - q.z), v = d / Math.max(30, (n.hour - q.hour) * 3600); if (d > 40 && v > W.run * 1.25) fast.push(`${what} ${v.toFixed(0)} m/s`); }
      if (c < 0) return;
      // (far off the land was asked by one point a square, and nobody sees them there)
      if (M.off[c] > 1000) return;
      const y = ground(q.x, q.z), deep = G.level - y, up = Math.min(...[[5, 0], [-5, 0], [0, 5], [0, -5]].map(([a, b]) => Math.abs(ground(q.x + a, q.z + b) - y) / 5));
      if (deep > 1.3 && q.doing !== "trek" && q.doing !== "flee" && q.doing !== "hunt" && !W.swims) wet.push({ g, what: `${what} ${deep.toFixed(1)} m deep` });
      if (up > W.climbs * 1.3) wall.push({ g, what: `${what} ${up.toFixed(1)}` });
    });
  }
  // (where we are at that hour, they are to be out of the way)
  for (const g of life.groups) {
    if (WAYS[kindOfName(g.of[0][0])].tame) continue;
    for (let s = 0, k = 0; s < end; s += 20) {
      const h = H.hour(s), [x, z] = at(s);
      while (k < g.track.length - 2 && g.track[k + 1].hour < h) k++;
      const a = g.track[k], b = g.track[k + 1] ?? a, t = Math.max(0, Math.min(1, (h - a.hour) / Math.max(1e-6, b.hour - a.hour)));
      if (Math.hypot(a.x + (b.x - a.x) * t - x, a.z + (b.z - a.z) * t - z) < 14) { lane.push(`${g.of[0][0]} ${g.id} at ${s} m`); break; }
    }
  }
  // (a step off a square's edge now and then is nothing, for the page puts everybody on the very ground; who stays there is a fault)
  const few = (l) => (l.length > life.groups.length / 100 ? l : []), some = (l) => few([...new Set(l.map((q) => q.g))].filter((g) => who(l, g) > 3 && who(l, g) > g.track.length / 8).map((g) => l.find((q) => q.g === g).what));
  no("faster than they can run", fast), no("in deep water", some(wet)), no("where it is too steep for them", some(wall)), no("in our way", lane.length > 6 ? lane : []);
  const { tried, caught } = life.hunts; if (tried > 20 && (caught / tried > 0.42 || caught / tried < 0.1)) no("hunts", [`${caught} of ${tried} caught`]);
  // -- the plan
  const near = [], close = [], file1 = [], size = {}, land = {};
  P.forEach((p, i) => {
    size[p.size] = (size[p.size] ?? 0) + 1;
    const [x, z] = at(p.s);
    if (Math.hypot(p.x - x, p.z - z) < 8) near.push(`${p.scene} at ${p.s} m`);
    if (p.seen[1] - p.seen[0] < 20 || p.seen[0] > p.s) near.push(`${p.scene} at ${p.s} m is not seen`);
    if (i && Math.abs(p.s - P[i - 1].s) < 120) close.push(`${p.s} and ${P[i - 1].s} m`);
  });
  if (D.scenes && !fault && !process.argv.includes("--all") && JSON.stringify(D.scenes) !== JSON.stringify(P)) no("not what the file has", [`${D.scenes.length} there, ${P.length} here`]);
  for (let s = 0; s < end; s += 100) (land[landAt(...at(s))] ??= { km: 0, l: [] }).km += 0.1;
  for (const p of P) land[landAt(...at(p.s))].l.push(p);
  no("too near the road, or hidden", near), no("too close to each other", close);
  const quiet = P.map((p, i) => [p.s - (P[i - 1]?.s ?? 0), p.s]).filter(([d]) => d > 1300), each = P.length / (end / 1000);
  if (each < 1.1 || each > 3.4) no("how many", [`${each.toFixed(2)} a km`]);
  console.log(`  ${P.length} scenes, ${each.toFixed(1)} a km (${Object.entries(size).map(([a, b]) => `${b} ${a}`).join(", ")}); ${tried} hunts, ${caught} caught; ${P.filter((p) => p.stop).length} worth a stop; ${(JSON.stringify(shown(w)).length / 1024).toFixed(0)} KB before packing${quiet.length ? `; quiet for more than 1.3 km before ${quiet.map(([d, s]) => `${(s / 1000).toFixed(1)} km (${(d / 1000).toFixed(1)})`).join(", ")}` : ""}`);
  for (const [k, q] of Object.entries(land)) if (q.km > 0.4) console.log(`  ${k.padEnd(18)} ${q.km.toFixed(1).padStart(4)} km ${String(q.l.length).padStart(3)}  ${["great", "middle", "small"].map((z) => { const n = {}; q.l.filter((p) => p.size === z).forEach((p) => { const id = `${p.scene} (${kindOfName(p.cast[0][0])})`; n[id] = (n[id] ?? 0) + 1; }); const t = Object.entries(n).map(([a, b]) => (b > 1 ? `${b} ${a}` : a)).join(", "); return t && `${z.toUpperCase()} ${t}`; }).filter(Boolean).join("; ")}`);
  say.forEach((l) => console.log(l));
  const dump = opt("dump");
  if (dump) writeFileSync(dump, JSON.stringify({ x0: M.x0, z0: M.z0, w: M.w, h: M.h, high: [...M.high].map(Math.round), is: [...M.is], off: [...M.off].map((v) => (v > 3000 ? 9999 : Math.round(v))), wood: [...M.wood].map((v) => Math.round(v * 9)), biome: [...M.biome], names: BIOMES.map((b) => b.name), road: Array.from({ length: Math.ceil(end / 50) }, (_, i) => [...at(i * 50).map(Math.round), +H.hour(i * 50).toFixed(4)]), groups: life.groups.map((g) => ({ of: g.of, kind: kindOfName(g.of[0][0]), hunts: !!WAYS[kindOfName(g.of[0][0])].hunts, track: g.track.map((q) => [+q.hour.toFixed(3), Math.round(q.x), Math.round(q.z), q.doing]) })), meets: life.meets.filter((m) => m.size !== "small").map((m) => [+m.hour.toFixed(3), Math.round(m.x), Math.round(m.z), m.what, m.ends, m.size, m.cast]), planned: P, weather: life.weather }));
}
console.log(bad ? `${bad} NOT RIGHT` : "all right");
process.exitCode = bad ? 1 : 0;
