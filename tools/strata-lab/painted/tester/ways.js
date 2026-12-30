// What do the savings of 27 December 2026 bring on a phone that has slowed itself down (heat.js)? `--trial=tester/ways.js` (trial.ts), pressed on the phone itself: some ten minutes. In every country the page's own picture, by turns: as it was; with the ground painted once for each point (once.ts); with
// what is built far off in fewer triangles, and left out while out of view (plainer.ts); with both; and of that, without the ground, without the depth that low things' far pictures write (cards.ts, `solid`), and with nothing in it. Then every step of a picture by itself, at one place (passes.ts), and a walk of half a minute.
const wait = (ms) => new Promise((f) => setTimeout(f, ms)), frame = () => new Promise((f) => requestAnimationFrame(f)), r1 = (v) => Math.round(v * 10) / 10, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
export default async (P, say, keep) => {
  const quick = !!globalThis.heatQuick, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t0 = performance.now(), L = P.parts, w = P.works, scene = L.land.mesh.parent, places = [], out = { what: "ways", graphics: P.info(), places, agent: navigator.userAgent }, B = await navigator.getBattery?.().catch(() => undefined), cell = () => (B ? { charge: Math.round(B.level * 100), plugged: B.charging } : undefined);
  out.cell = [cell()]; const c = R.domElement; out.size = [L.dev().main.width, L.dev().main.height, c.width, c.height];
  let all = false, points = w.points; Object.defineProperty(w, "points", { get: () => (all ? 1e9 : points), set: (v) => (points = v), configurable: true });
  const built = () => w.all.flatMap((q) => [q.near, q.far, q.caster, ...q.turns, ...q.plainer.map((p) => p.mesh)]).filter(Boolean), as = (once, less) => { P.tune({ once }); all = !less; for (const m of built()) m.frustumCulled = less; w.step(P.walker(), w.now); };
  // (low things' far pictures, once more, without the depth)
  const flat = new Map(), bare = (on) => P.low().group.traverse((o) => { if (!o.isMesh || !o.material.isMeshLambertMaterial) return; if (!on) return void (o.userData.deep && ((o.material = o.userData.deep), delete o.userData.deep)); const m = o.material; if (!flat.has(m)) { const k = m.clone(), key = m.customProgramCacheKey(); k.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); const was = s.fragmentShader; s.fragmentShader = was.replaceAll("gl_FragDepth =", "float unasked1 ="); out.bare = (out.bare ?? 0) + (was !== s.fragmentShader ? 1 : 0); }; k.customProgramCacheKey = () => key + "bare"; k.alphaToCoverage = m.alphaToCoverage; flat.set(m, k); } o.userData.deep = m; o.material = flat.get(m); });
  let hid = []; const none = (on) => { if (on) (hid = scene.children.filter((o) => o.visible && !o.isLight && o.type !== "Object3D")), hid.forEach((o) => (o.visible = false)); else hid.forEach((o) => (o.visible = true)); }, ground = (on) => (L.land.mesh.visible = !on);
  const WAYS = [["was", false, false], ["once", true, false], ["less", false, true], ["both", true, true], ["bothBare", true, true, bare], ["bothNoGround", true, true, ground], ["nothing", true, true, none]];
  const one = () => { end(); const t = performance.now(); P.draw(1 / 30); const a = performance.now(); end(); return [a - t, performance.now() - t, R.info.render.triangles]; };
  const land = P.countries().slice(0, quick ? 2 : 99), ROUNDS = quick ? 1 : 3, EACH = quick ? 2 : 4;
  for (const [i, k] of land.entries()) {
    const m = k.from + 0.45 * (k.to - k.from), o = { name: k.name, km: r1(m / 1000), all: {}, told: {}, at: Math.round((performance.now() - t0) / 1000) }; places.push(o); say(`Testing… ${i + 1} of ${land.length}, ${k.name}: going there`);
    await P.stand(m); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); P.settle?.(); for (let q = 0; q < 3; q++) one(), await frame();
    o.there = Math.round((performance.now() - t0) / 1000); const t = WAYS.map(() => [[], []]);
    try {
      for (let r = 0; r < ROUNDS + 1; r++) for (let j = 0; j < WAYS.length; j++) { const v = r % 2 ? WAYS.length - 1 - j : j, [name, once, less, off] = WAYS[v]; say(`Testing… ${i + 1} of ${land.length}, ${k.name}, ${Math.round((100 * (r * WAYS.length + j)) / (WAYS.length * (ROUNDS + 1)))}%`);
        as(once, less); off?.(true); try { for (let e = 0; e < EACH; e++) { await frame(); const q = one(); if (r && e) t[v][0].push(q[0]), t[v][1].push(q[1]); } } finally { off?.(false); } }
    } finally { as(true, true); }
    WAYS.forEach(([name], v) => ((o.all[name] = r1(mid(t[v][1]) ?? 0)), (o.told[name] = r1(mid(t[v][0]) ?? 0))));
    if (i === land.length - 1 && !quick) { await keep(out); say("Testing… step by step, some four minutes, the last long part"); o.steps = await P.passes({ times: 2, tries: 2 }); }
    await keep(out);
  }
  // and a walk, as the page does it
  await P.stand(land[1].from + 1500); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); const step = [], pic = [], until = performance.now() + (quick ? 2000 : 30000); let t1 = performance.now(); P.walk(true, 1); while (performance.now() < until) { await frame(); const t = performance.now(), dt = Math.min(0.1, (t - t1) / 1000); if (t - t1 < 28) continue; t1 = t; say("Testing… walking"); P.onward(dt); step.push(performance.now() - t); P.draw(dt); pic.push(dt * 1000); } P.walk(false);
  out.walk = { step: r1(mid(step)), stepMost: r1(Math.max(...step)), picture: r1(mid(pic)), n: pic.length }; out.cell.push(cell()); out.took = Math.round((performance.now() - t0) / 1000); const saved = await keep(out), sum = (n) => Math.round(places.reduce((a, p) => a + p.all[n], 0) / places.length); say(`${saved ? "Saved" : "Not saved"}: ${sum("both")} ms a picture, was ${sum("was")}`);
};
