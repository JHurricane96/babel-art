// @ts-nocheck (runs in Node, whose types this project does not have)
// Does standing water end in a wall anywhere (its edge over ground that lies lower)? Does it stand higher than the way beside it, or slope? (Rice terraces and lava lie in steps and streams on hills.)   npx tsx painted/pools.ts 20261223
import { generateWorld } from "../../../engine/strata/world2d";
import { pointAt, refine } from "../vista/journey";
import { ground, setLand, shaped } from "../vista/land";
import { REGIONS, countries, shapeOf } from "./regions";
const seed = Number(process.argv[2]), L = countries(generateWorld(seed, { n: 512 })), sh = shapeOf(L, L.region);
setLand(L); shaped(sh);
const j0 = L.route, all = j0.coarseAt.at(-1), from = j0.from, j = { ...j0, stops: [] }, cell = (x, z) => Math.floor(L.n - z / L.cell) * L.n + Math.floor(x / L.cell);
let [x, z] = pointAt(j.coarse, j.coarseAt, from), at = 0, places = 0, last = -1e9, worst = 0, slopes = 0, wet = 0; const by = {}, list = [];
for (let s = 2500; s <= 40000; s += 2500) {
  const way = refine(j, x, z, from + s, 0.45) ?? refine(j, x, z, from + s, 0.45, true);
  if (!way) continue;
  for (let i = 1; i < way.length; i++) {
    const d = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); at += d;
    if (at - last < 20) continue;
    last = at; const [px, pz] = way[i], h = ground(px, pz); let up = 0, sl = 0;
    for (const r of [12, 25, 45, 70]) for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, X = px + Math.sin(a) * r, Z = pz + Math.cos(a) * r, g = ground(X, Z), lv = sh.level; if (lv < g + 0.02 || lv < -1e8) continue; wet++; up = Math.max(up, lv - h); ground(X + 5, Z); if (sh.level > -1e8) sl = Math.max(sl, Math.abs(sh.level - lv) / 5); }
    if (sl > 0.004) slopes++;
    if (up > 0.6) { const n = REGIONS[(L.region[cell(px, pz)] || 1) - 1].name; by[n] = (by[n] ?? 0) + 1; places++; if (up > worst) worst = up; list.push(`${(at / 1000).toFixed(2)} km ${n} ${up.toFixed(1)} m`); }
  }
  [x, z] = way.at(-1);
}
// (all over the level countries, near their borders, where it could)
let walls = 0, looked = 0, high = 0, where = "";
for (let c = L.n * 3; c < L.n * (L.n - 3); c++) {
  const r = L.region[c]; if (!r || REGIONS[r - 1].keep !== "level" || L.tables.depth[c] < 1 || L.tables.depth[c] > 2 || (c * 7919) % 6 > 1) continue;
  for (let k = 0; k < 10; k++) { const X = ((c % L.n) + ((k * 0.618) % 1)) * L.cell, Z = (L.n - Math.floor(c / L.n) - ((k * 0.381 + 0.13) % 1)) * L.cell, g = ground(X, Z), lv = sh.level; if (lv < g) continue; looked++;
    for (const [a, b] of [[4, 0], [0, 4], [-4, 0], [0, -4]]) { const q = ground(X + a, Z + b); if (sh.level < -1e8 && lv - q > 0.4) { walls++; if (lv - q > high) (high = lv - q), (where = `${REGIONS[r - 1].name} at ${X.toFixed(0)} ${Z.toFixed(0)}`); } } }
}
const others = Object.entries(by).filter(([n]) => !["Rice terraces", "Fire land", "Blue ice"].includes(n)).reduce((a, [, v]) => a + v, 0);
console.log(`${walls ? "BAD" : "ok "}  ${seed}: ${walls} walls of water in ${looked} places looked at${walls ? `, the highest ${high.toFixed(1)} m (${where})` : ""}`);
console.log(`${others ? "BAD" : "ok "}  ${seed}: ${others} places in level countries, ${places} in all, in ${(at / 1000).toFixed(0)} km (one every 20 m) with water more than 0.6 m above the way within 70 m, the worst ${worst.toFixed(1)} m ${JSON.stringify(by)}; ${slopes} where it slopes`);
if (process.argv.includes("--list")) console.log(list.join("\n"));
