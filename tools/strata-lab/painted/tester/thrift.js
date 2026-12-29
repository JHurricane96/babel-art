// Which ways of drawing the grass, and of working out where people and animals are, are quicker on a phone (tester/floor.js said that these two cost the most)? `--trial=tester/thrift.js` (trial.ts), pressed on the phone itself: some five minutes. In three countries, picture after picture as the page itself goes on: as it is, with each
// of three thrifts (each point of the poses by itself, posed.ts; the nearest tufts first; the sun told once to each tuft, plants.ts), with all of them, and what is left to gain. Then whether the picture is the same on this chip; then a walk, as it was and with all of them, by turns.
const wait = (ms) => new Promise((f) => setTimeout(f, ms)), frame = () => new Promise((f) => requestAnimationFrame(f)), r1 = (v) => Math.round(v * 10) / 10, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
export default async (P, say, keep) => {
  const quick = !!globalThis.heatQuick, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t0 = performance.now(), L = P.parts, scene = L.land.mesh.parent, places = [], out = { what: "thrift", graphics: P.info(), places, agent: navigator.userAgent, loading: { ...P.loaded(), marks: P.marks } }, c = R.domElement;
  out.size = [L.dev().main.width, L.dev().main.height, c.width, c.height];
  const off = (o, k, f = () => {}) => (on) => { if (on) o[k] = f; else delete o[k]; }, bald = (on) => (L.grass.group.visible = !on);
  // (the grass with another fragment shader: without its light, and without asking for the sharp shadows. Only to be timed)
  const other = (name, change) => { const made = new Map(), had = new Map(); return (on) => L.grass.rings.forEach(({ mesh }) => { if (!on) return void (had.has(mesh) && ((mesh.material = had.get(mesh)), had.delete(mesh))); const m = mesh.material; if (!made.has(m)) { const k = m.clone(), key = m.customProgramCacheKey(); k.onBeforeCompile = (h, r) => { m.onBeforeCompile(h, r); h.fragmentShader = change(h.fragmentShader); }; k.customProgramCacheKey = () => key + name; made.set(m, k); } had.set(mesh, m), (mesh.material = made.get(m)); }); };
  const unlit = other("unlit", () => "void main() { gl_FragColor = vec4(0.1, 0.2, 0.05, 1.0); }"), shadeless = other("shadeless", (f) => { const g = f.replace(/getShadow\( directional/g, "unasked( directional"); if (g === f) throw new Error("the sharp shadows are asked for another way now"); return "#define unasked(a, b, c, d, e, g) 1.0\n" + g; });
  const NOW = { byPoint: false, nearFirst: false, tufts: false }, ALL = { byPoint: true, nearFirst: true, tufts: true }, more = off(L.posed, "run", (r) => { for (let k = 0; k < 4; k++) Object.getPrototypeOf(L.posed).run.call(L.posed, r); });
  const WAYS = [["now", NOW], ["byPoint", { ...NOW, byPoint: true }], ["nearFirst", { ...NOW, nearFirst: true }], ["tufts", { ...NOW, tufts: true }], ["all", ALL], ["allNoSharp", ALL, shadeless], ["allUnlit", ALL, unlit], ["allNoGrass", ALL, bald], ["threeMore", NOW, more], ["threeMoreByPoint", { ...NOW, byPoint: true }, more], ["nowNoPoses", NOW, off(L.posed, "run")]];
  // (so many pictures as they come, and what the page itself was at work for each)
  const EACH = quick ? 3 : 10, run = async () => { const told = []; await frame(); P.draw(1 / 30); await frame(); P.draw(1 / 30); end(); let t = await frame(); const a = performance.now(); for (let k = 0; k < EACH; k++) { const b = performance.now(); P.draw(1 / 30); told.push(performance.now() - b); await frame(); } end(); return [(performance.now() - a) / EACH, mid(told)]; };
  // (is it the same picture on this chip? The same moment as it is, twice, with each thrift, and with a fault, to see that it would show: how many points of 10,000 differ by more than 8 and 24 of 255, and the most)
  const pen = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d", { willReadFrequently: true }), still = off(L.posed, "run"), shot = (o, stuck) => { P.tune(o); still(!!stuck); try { for (let k = 0; k < 8; k++) P.draw(0); pen.drawImage(c, 0, 0); return pen.getImageData(0, 0, c.width, c.height).data; } finally { still(false); } };
  const unlike = (a, b) => { let n = 0, m = 0, most = 0; for (let q = 0; q < a.length; q += 4) { const d = Math.max(Math.abs(a[q] - b[q]), Math.abs(a[q + 1] - b[q + 1]), Math.abs(a[q + 2] - b[q + 2])); if (d > 8) n++; if (d > 24) m++; if (d > most) most = d; } return [n, m].map((v) => r1((40000 * v) / a.length)).concat(most); };
  const same = async () => { P.tune(NOW); P.draw(0); still(true); P.draw(1 / 3); still(false); const late = shot(NOW, true); await frame(); const a = shot(NOW), b = shot(NOW), o = { twice: unlike(a, b), late: unlike(b, late) }; for (const [name, way] of [["byPoint", { byPoint: true }], ["nearFirst", { nearFirst: true }], ["tufts", { tufts: true }]]) { await frame(); o[name] = unlike(b, shot({ ...NOW, ...way })); } P.tune(ALL); return o; };
  // (towards those we walk with, and to the other side; how far off they are is told, too)
  const sames = async () => { const l = [], w = P.where(), [x, z] = P.partyAt(), had = P.eye.yaw, to = Math.atan2(x - w.x, z - w.z); for (const [k, yaw] of [had, to, to + 0.4, to + Math.PI].entries()) { for (let q = 0; q < 10; q++) P.step(1 / 30); P.eye.yaw = yaw; l.push({ ...(await same()), off: r1(Math.hypot(x - w.x, z - w.z)) }); if (quick && k > 1) break; } P.eye.yaw = had; return l; };
  const land = P.countries(), some = (quick ? [0] : [0, Math.floor(land.length / 2), land.length - 1]).map((i) => land[i]), ROUNDS = quick ? 1 : 3;
  for (const [i, k] of some.entries()) {
    const m = k.from + 0.45 * (k.to - k.from), o = { name: k.name, km: r1(m / 1000), all: {}, told: {} }; places.push(o); say(`Testing… ${i + 1} of ${some.length}, ${k.name}: going there`);
    await P.stand(m); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); P.settle?.(); for (let q = 0; q < 3; q++) await run();
    o.there = Math.round((performance.now() - t0) / 1000); const t = WAYS.map(() => [[], []]);
    try {
      for (let r = 0; r < ROUNDS + 1; r++) for (let j = 0; j < WAYS.length; j++) { const v = r % 2 ? WAYS.length - 1 - j : j, [, way, away] = WAYS[v]; say(`Testing… ${i + 1} of ${some.length}, ${k.name}, ${Math.round((100 * (r * WAYS.length + j)) / (WAYS.length * (ROUNDS + 1)))}%`);
        P.tune(way); away?.(true); try { const q = await run(); if (r || quick) t[v][0].push(q[0]), t[v][1].push(q[1]); } finally { away?.(false); } }
    } finally { P.tune(ALL); }
    WAYS.forEach(([name], v) => ((o.all[name] = t[v][0].map(r1)), (o.told[name] = r1(mid(t[v][1])))));
    { // (an empty picture, and the wait for it)
      const l = []; for (let q = 0; q < 9; q++) { await frame(); const a = performance.now(); R.setRenderTarget(null); R.clear(); end(); l.push(performance.now() - a); } o.wait = r1(mid(l)); }
    o.same = await sames();
    await keep(out);
  }
  out.walk = { now: [], all: [] }; await P.stand(some[0].from + 1000); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); P.walk(true, 1);
  for (const all of quick ? [false, true] : [false, true, true, false, false, true]) { P.tune(all ? ALL : NOW); const pic = []; await frame(); let t1 = performance.now(); const until = t1 + (quick ? 2000 : 9000); while (performance.now() < until) { await frame(); const t = performance.now(), dt = Math.min(0.1, (t - t1) / 1000); if (t - t1 < 28) continue; pic.push(t - t1); t1 = t; say("Testing… walking"); P.onward(dt); P.draw(dt); } out.walk[all ? "all" : "now"].push(r1(mid(pic))); }
  P.walk(false); out.same = await sames(); out.took = Math.round((performance.now() - t0) / 1000);
  const saved = await keep(out), sum = (n) => Math.round(places.reduce((a, p) => a + mid(p.all[n]), 0) / places.length); say(`${saved ? "Saved" : "Not saved"}: ${sum("all")} ms a picture, was ${sum("now")}`);
};
