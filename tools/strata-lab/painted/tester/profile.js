// A question for walk.mjs ask (put by run.mjs, which sets O): where does the time of a picture go? For the owner's question of 2026-12-30 (weaker hardware for the wall). At each place (`at`, km) one walks at `pace`, all that is wanted is made, `warm` pictures go by, then `each` are measured, three ways by turns:
// (a) the card's own clock for every part of the picture, one part after the other (EXT_disjoint_timer_query_webgl2; a new part begins where the next draw goes into another picture or is of another kind); (b) the same clock once round the whole picture; (c) waited for from outside, as whole.js does, and the page's own thread by part.
// Told: one line a place: `card` and `page`, ms a picture by part (the mean, for the parts must add up). laptop only: software has no such clock. tester/flame.py makes the picture of it.
const o = { at: [], warm: 90, each: 150, pace: 1, ...O }, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), rest = (t = 1) => new Promise((f) => setTimeout(f, t));
const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"), dev = P.parts.dev(), G = P.parts, W = P.wood(), L = P.low(), mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), mid = (l, k = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(k * l.length))] ?? 0;
// ---- whose is it that is drawn
const owner = new WeakMap(), own = (x, name) => x?.traverse?.((c) => owner.set(c, name)), names = () => { own(W.group, "trees"), own(L.group, "shrubs"), own(P.works.group, "built"), own(G.grass.group, "grass"), own(G.land.group ?? G.land.mesh, "land"), own(G.sky, "sky"), own(P.life?.group, "birds"); for (const b of P.herds.bands ?? []) own(b.group ?? b.mesh, "animals and people"); };
const of = (m) => { for (let p = m; p; p = p.parent) { const n = owner.get(p); if (n) return n; } return m.isMesh && m.geometry?.isInstancedBufferGeometry ? "other" : "full"; };
// ---- the card's clock
let phase = "start", on = false, cur, active, asked = [], nth = 0; const calls = new Map();
const cut = () => { if (active) gl.endQuery(ext.TIME_ELAPSED_EXT), (active = undefined); }, part = (key) => { if (!on || key === cur) return; cut(); cur = key; if (ext) { active = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, active); asked.push([key, active]); } };
const target = () => { const t = R.getRenderTarget(); return t ? `${t.width}x${t.height}${t.textures?.length > 1 ? `x${t.textures.length}` : ""}` : "screen"; };
const had = R.renderBufferDirect, size = () => `${dev.main.width}x${dev.main.height}`;
R.renderBufferDirect = function (cam, scene, g, m, ob, group) {
  if (on) { const t = target(), sh = /^(\d+)x\1$/.test(t) && +t.split("x")[0] >= 1024 && !(R.getRenderTarget() === dev.main); let w = of(ob), key;
    if (phase === "scene" && R.getRenderTarget() === dev.main) key = `scene|${w}`; else if (phase === "scene" && sh) key = `sharp shadows|${w}`; else if (phase === "scene") key = `finish|${t} ${nth++}`; else if (phase === "brushes") key = w === "full" ? `brushes|${nth++} ${t}` : `brushes|motion of ${w}`; else key = `${phase}|${w === "full" ? "" : w} ${t}`;
    part(key); const c = calls.get(key) ?? calls.set(key, [0, 0]).get(key), b = R.info.render.triangles; c[0]++; had.call(R, cam, scene, g, m, ob, group); c[1] += R.info.render.triangles - b; return; }
  had.call(R, cam, scene, g, m, ob, group);
};
// ---- the page's own thread
const spans = new Map(), wrap = (x, k, name, ph) => { const f = x?.[k]; if (typeof f !== "function") return; x[k] = function (...a) { const was = phase, t = performance.now(); if (ph) (phase = ph), (nth = 0); try { return f.apply(this, a); } finally { if (ph) phase = was; const q = spans.get(name) ?? spans.set(name, 0).get(name); spans.set(name, q + performance.now() - t); } }; undo.push(() => (x[k] = f)); }, undo = [];
wrap(P.herds, "tell", "herds: told to the card"), wrap(P.herds, "step", "herds: step"), wrap(P.herds.stage, "step", "herds: step > stage"), wrap(G.land, "aim", "land: chosen"), wrap(W, "see", "trees: chosen"), wrap(L, "see", "shrubs: chosen"), wrap(W, "trim", "trees: trimmed"), wrap(L, "trim", "shrubs: trimmed"), wrap(G.grass, "see", "grass: chosen", "grass chosen"), wrap(G.grass, "shine", "grass: light", "grass light"), wrap(G.light, "follow", "far shadows", "far shadows"), wrap(G.posed, "run", "poses", "poses"), wrap(dev, "run", "scene and finish", "scene");
const drawn = dev.run; dev.run = function (...a) { drawn.apply(this, a); phase = "brushes"; nth = 0; }; undo.push(() => (dev.run = drawn));
const out = [`size ${size()}, out ${dev.out.width}x${dev.out.height}, canvas ${R.domElement.width}x${R.domElement.height}; clock ${!!ext}; ${JSON.stringify(P.room?.() ?? {})}`];
for (const km of o.at) {
  P.walk(false, o.pace); await P.stand(km * 1000); for (let k = 0; P.busy() && k < 9000; k++) P.step(0), await rest(); P.settle?.(); P.walk(true, o.pace); names();
  const waited = [], step = [], told = [], whole = []; asked = []; calls.clear(); spans.clear(); let n = 0, m = 0;
  for (let k = 0; k < o.warm + 3 * o.each; k++) {
    const real = k >= o.warm, how = k % 3; await rest(); if (real && how === 2) end();
    phase = "before"; nth = 0; const s0 = new Map(spans), a = performance.now(); P.onward(1 / 30); const b = performance.now(); P.set({ time: P.time() + 1 / 30 });
    let q; if (real && how === 0) (on = true), (cur = undefined), n++, part("before|"); else if (real && how === 1 && ext) (q = gl.createQuery()), gl.beginQuery(ext.TIME_ELAPSED_EXT, q), whole.push(q);
    P.draw(1 / 30); const c = performance.now(); if (on) cut(), (on = false); if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
    if (real && how === 2) { end(); waited.push(performance.now() - a), step.push(b - a), told.push(c - b), m++; } else { for (const [s, v] of s0) spans.set(s, v); for (const s of [...spans.keys()]) if (!s0.has(s)) spans.delete(s); }
  }
  for (let k = 0; k < 200 && asked.length && !gl.getQueryParameter(asked[asked.length - 1][1], gl.QUERY_RESULT_AVAILABLE); k++) await rest(10);
  const card = new Map(); for (const [key, q] of asked) { const v = ext && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) ? gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 : 0; card.set(key, (card.get(key) ?? 0) + v); if (ext) gl.deleteQuery(q); }
  const w = whole.map((q) => { const v = gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) ? gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 : NaN; gl.deleteQuery(q); return v; }).filter((v) => v === v);
  out.push(JSON.stringify({ km, name: P.countries().find((c) => km * 1000 >= c.from && km * 1000 < c.to)?.name, disjoint: ext ? !!gl.getParameter(ext.GPU_DISJOINT_EXT) : null, waited: [+mid(waited).toFixed(1), +mid(waited, 0.95).toFixed(1)], whole: [+mid(w).toFixed(2), +mean(w).toFixed(2)], step: +mean(step).toFixed(2), draw: +mean(told).toFixed(2), triangles: R.info.render.triangles,
    card: Object.fromEntries([...card].map(([k, v]) => [k, +(v / n).toFixed(3)]).filter((e) => e[1] >= 0.005 || !ext)), calls: Object.fromEntries([...calls].map(([k, v]) => [k, [+(v[0] / n).toFixed(1), Math.round(v[1] / n)]])), page: Object.fromEntries([...spans].map(([k, v]) => [k, +(v / m).toFixed(3)])) }));
}
R.renderBufferDirect = had; undo.reverse().forEach((f) => f()); P.walk(false, o.pace); return out.join("\n");
