// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the day's way climb over anything as steep as a wall? There the camera hops up and down again, at 30x within a second. By arithmetic, from the page's own way in full detail (worker.ts, `way`) and the land under it, every metre:
//   npx tsx tools/strata-lab/painted/tester/hops.ts 20261224[,20261225,...] [m up or down: 5] [within so many metres: 12]
let got: any; globalThis.self = { postMessage: (m) => { if (m.error) throw Error(m.error); got = m; } } as any;
await import("../worker");
const ask = (job) => { got = undefined; (self as any).onmessage({ data: job }); return got; };
const { generateWorld } = await import("../../../../engine/strata/world2d"), { REGIONS, countries, regionOf } = await import("../regions"), { biomeAt, ground, G } = await import("../../vista/land");
const RISE = Number(process.argv[3] ?? 5), WITHIN = Number(process.argv[4] ?? 12);
for (const seed of process.argv[2].split(",").map(Number)) {
  const L = countries(generateWorld(seed, { n: 512 })); ask({ type: "land", data: L });
  const p = ask({ type: "places", land: L, km: 40 }), way = []; let [x, z] = p.coarse[0], to = 0;
// (from 1dde7ca on the day has one road, and the worker is asked for it whole)
  const road = (() => { try { return ask({ type: "road", coarse: p.coarse, coarseAt: p.coarseAt, places: p.spots.map(({ x, z, at }) => ({ x, z, at })), total: 40000 }).road; } catch { return; } })();
  if (road) for (const q of road.way) way.push([q[0], q[1]]);
  else while (to < 40000) { to += 2500; const w = ask({ type: "way", coarse: p.coarse, coarseAt: p.coarseAt, x, z, to: Math.min(to, 40000) }).way, pts = w?.pts ?? w; if (!pts?.length || pts.length < 2) { console.log(`   no way from ${to - 2500}`); continue; } for (const q of pts) way.push([q[0], q[1]]); [x, z] = way.at(-1); }
  const h = [], at = []; let s = 0, left = 0; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], n = Math.hypot(c - a, d - b); if (n > 400) { s += n; continue; } for (; left < n; left++) { const u = a + ((c - a) * left) / n, v = b + ((d - b) * left) / n, g = ground(u, v); h.push(Math.max(g, G.level > g ? G.level : g)); at.push([s + left, u, v]); } left -= n; s += n; }
  const found = []; for (let i = WITHIN; i < h.length; i++) { const r = h[i] - h[i - WITHIN]; if (Math.abs(r) >= RISE) { const f = found.at(-1); if (f && at[i][0] - f.to < 60) { f.to = at[i][0]; if (Math.abs(r) > Math.abs(f.r)) (f.r = r), (f.i = i); f.lo = Math.min(f.lo, h[i], h[i - WITHIN]); f.hi = Math.max(f.hi, h[i], h[i - WITHIN]); } else found.push({ from: at[i][0], to: at[i][0], r, i, lo: Math.min(h[i], h[i - WITHIN]), hi: Math.max(h[i], h[i - WITHIN]) }); } }
  console.log(`${seed}: ${(s / 1000).toFixed(1)} km of way, ${found.length} places where it goes ${RISE} m up or down within ${WITHIN} m`);
  for (const f of found.sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 12)) console.log(`  ${(at[f.i][0] / 1000).toFixed(3)} km of the way, ${REGIONS[regionOf(biomeAt(at[f.i][1], at[f.i][2]))]?.name ?? "elsewhere"}: ${f.r.toFixed(1)} m within ${WITHIN} m; the land there from ${f.lo.toFixed(0)} to ${f.hi.toFixed(0)} m, over ${(f.to - f.from).toFixed(0)} m (x ${at[f.i][1].toFixed(0)}, z ${at[f.i][2].toFixed(0)})`);
}
