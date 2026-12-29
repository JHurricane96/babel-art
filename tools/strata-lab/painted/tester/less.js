// What is it worth that the ground is painted once for each point (once.ts), and that what is built far off has fewer triangles and is left out while out of view (plainer.ts, works.ts)? On one page, by turns: as it was, with the one, with both; in every
// country. walk.mjs ask --js=tester/less.js --seed=20261227 --patient --w=1637 --h=835 (and --lite, as a phone has it), LANDS=new; packed for the desk, `timed`. (How such a test is made: pair.js.)
const PLACES = [2.8, 8.6, 14.9, 18.9, 23.5, 27.5, 31.8, 37, 43.1, 48], ROUNDS = 8, EACH = 12, FIRST = 5;
const L = P.parts, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), rest = (t = 4) => new Promise((f) => setTimeout(f, t)), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], out = [], w = P.works;
let all = false, points = w.points; Object.defineProperty(w, "points", { get: () => (all ? 1e9 : points), set: (v) => (points = v) });
const parts = () => w.all.flatMap((q) => [q.near, q.far, q.caster, ...q.turns, ...q.plainer.map((p) => p.mesh)]).filter(Boolean);
const as = (once, less) => { P.tune({ once }); all = !less; for (const m of parts()) m.frustumCulled = less; w.step(P.walker(), w.now); };
const WAYS = [["as it was", false, false], ["the ground once", true, false], ["the built things", false, true], ["both", true, true]];
for (const km of PLACES) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(); P.settle?.(); for (let k = 0; k < 20; k++) P.step(1 / 60), P.draw(1 / 60), end(), await rest(8);
  const t = WAYS.map(() => []), n = [], some = async (i, keep) => { as(WAYS[i][1], WAYS[i][2]); for (let k = 0; k < EACH; k++) { await rest(1); end(); const a = performance.now(); P.draw(1 / 60); end(); if (keep && k >= FIRST) t[i].push(performance.now() - a); } };
  for (let i = 0; i < WAYS.length; i++) await some(i, false);
  for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < WAYS.length; i++) await some(r % 2 ? WAYS.length - 1 - i : i, true);
  L.land.mesh.visible = false; const e = []; for (let k = 0; k < 20; k++) { await rest(1); end(); const a = performance.now(); P.draw(1 / 60); end(); if (k > 5) e.push(performance.now() - a); } L.land.mesh.visible = true;
  out.push(`${km} ${P.countries().find((c) => km * 1000 >= c.from && km * 1000 < c.to)?.name}: ${WAYS.map(([name], i) => `${name} ${mid(t[i]).toFixed(1)}`).join(", ")}; without the ground ${mid(e).toFixed(1)} ms`);
}
return `${L.dev().main.width}x${L.dev().main.height}\n` + out.join("\n");
