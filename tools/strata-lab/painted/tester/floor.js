// Where does a phone's time go when nothing is in view (69.5 of 100 ms in Test speed of 28 December 2026), and what is it worth to work out the poses of people and animals once a picture (posed.ts)? `--trial=tester/floor.js` (trial.ts), pressed on the phone itself: some seven minutes. In three countries the page goes on by
// itself as it always does, picture after picture without a wait between, by turns: as it was, with the poses once, and then with one thing after the other taken away till only an empty picture is left. Then a walk, as it was and with the poses once, by turns.
const wait = (ms) => new Promise((f) => setTimeout(f, ms)), frame = () => new Promise((f) => requestAnimationFrame(f)), r1 = (v) => Math.round(v * 10) / 10, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
export default async (P, say, keep) => {
  const quick = !!globalThis.heatQuick, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), t0 = performance.now(), L = P.parts, scene = L.land.mesh.parent, places = [], out = { what: "floor", graphics: P.info(), places, agent: navigator.userAgent, loading: { ...P.loaded(), marks: P.marks } }, c = R.domElement;
  out.size = [L.dev().main.width, L.dev().main.height, c.width, c.height];
  // (put another in the place of one of its functions, and take it away again)
  const off = (o, k, f = () => {}) => (on) => { if (on) o[k] = f; else delete o[k]; }, movers = (on) => scene.children.forEach((o) => { if (on && o.visible && o.userData.moves) (o.visible = false), (o.userData.away = true); else if (!on && o.userData.away) (o.visible = true), delete o.userData.away; });
  let hid = []; const none = (on) => { if (on) (hid = scene.children.filter((o) => o.visible && !o.isLight && o.type !== "Object3D")), hid.forEach((o) => (o.visible = false)); else hid.forEach((o) => (o.visible = true)), (hid = []); };
  // (herds show theirs anew each picture: so in place of drawing them)
  const own = R.render, less = (what) => (on) => { if (on) R.render = function (s, k) { if (s === scene) what(true); try { return own.call(R, s, k); } finally { if (s === scene) what(false); } }; else R.render = own; };
  const nothing = less(none), marks = off(P.style(), "draw", () => ""), far = off(L.light, "follow"), grass = off(L.grass, "see"), all = (...l) => (on) => l.forEach((f) => f(on)), quiet = (on) => (L.dev().quiet = on);
  // (the grass in fewer pieces: how much of its time is its triangles? Only to be timed: it is not to look so)
  const pieces = new Map(), few = (on) => L.grass.rings.forEach(({ o: { blades, seg }, g }) => { if (!pieces.has(g)) { const l = [], keep = seg > 2 ? [0, 2, seg] : [0, seg]; for (let b = 0; b < blades; b++) { const v = b * (2 * seg + 1), at = keep.map((i) => v + 2 * i); if (keep.length > 2) l.push(at[0], at[0] + 1, at[1] + 1, at[0], at[1] + 1, at[1]); l.push(at.at(-2), at.at(-2) + 1, at.at(-1)); } const k = g.index.clone(); k.array = new g.index.array.constructor(l); k.count = l.length; pieces.set(g, [g.index, k]); } g.setIndex(pieces.get(g)[on ? 1 : 0]); }), bald = (on) => (L.grass.group.visible = !on), kept = R.shadowMap.render;
  // (and as many triangles with next to no arithmetic: straight blades of one colour)
  const straight = new Map(), stiff = (on) => L.grass.rings.forEach(({ mesh, to }) => { if (!straight.has(mesh)) straight.set(mesh, [mesh.material, new (scene.children.find((o) => o.isMesh && o.material?.isShaderMaterial).material.constructor)({ side: 2, uniforms: { t0: { value: to.textures[0] } }, vertexShader: "attribute vec3 blade; attribute float pick; uniform highp sampler2D t0; void main() { int i = int(pick + 0.5); vec4 t = texelFetch(t0, ivec2(i % 512, i / 512), 0); gl_Position = projectionMatrix * viewMatrix * vec4(t.xyz + vec3(position.x + 0.015 * blade.x * (1.0 - blade.y), t.w * 0.9 * blade.y, position.y), 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.1, 0.2, 0.05, 1.0); }" })]); mesh.material = straight.get(mesh)[on ? 1 : 0]; });
  // (and with all its arithmetic for where each blade is, but none for its light)
  const unlit = new Map(), flat = (on) => L.grass.rings.forEach(({ mesh }) => { if (!unlit.has(mesh)) { const m = mesh.material, k = m.clone(), key = m.customProgramCacheKey(); k.onBeforeCompile = (h, r) => { m.onBeforeCompile(h, r); h.fragmentShader = "void main() { gl_FragColor = vec4(0.1, 0.2, 0.05, 1.0); }"; }; k.customProgramCacheKey = () => key + "flat"; unlit.set(mesh, [m, k]); } mesh.material = unlit.get(mesh)[on ? 1 : 0]; });
  const dim = (on) => (R.shadowMap.render = on ? () => {} : kept);
  const WAYS = [["was", false], ["poses", true], ["posesFiveMore", true, off(L.posed, "run", (r) => { for (let k = 0; k < 6; k++) Object.getPrototypeOf(L.posed).run.call(L.posed, r); })], ["noMovers", true, less(movers)], ["noMarks", true, marks], ["noGrass", true, bald], ["fewerPieces", true, few], ["flatGrass", true, flat], ["stiffGrass", true, stiff], ["noNearShadows", true, dim], ["nothing", true, nothing], ["andNoMarks", true, all(nothing, marks)], ["andNoFarShadows", true, all(nothing, marks, far)], ["andNoGrassPlaced", true, all(nothing, marks, far, grass)], ["noPicture", true, all(marks, far, grass, quiet)]];
  // (so many pictures as they come, and what the page itself was at work for each)
  const EACH = quick ? 3 : 10, run = async () => { const told = []; await frame(); P.draw(1 / 30); await frame(); P.draw(1 / 30); end(); let t = await frame(); const a = performance.now(); for (let k = 0; k < EACH; k++) { const b = performance.now(); P.draw(1 / 30); told.push(performance.now() - b); await frame(); } end(); return [(performance.now() - a) / EACH, mid(told)]; };
  const land = P.countries(), some = (quick ? [0] : [0, Math.floor(land.length / 2), land.length - 1]).map((i) => land[i]), ROUNDS = quick ? 1 : 3;
  for (const [i, k] of some.entries()) {
    const m = k.from + 0.45 * (k.to - k.from), o = { name: k.name, km: r1(m / 1000), all: {}, told: {} }; places.push(o); say(`Testing… ${i + 1} of ${some.length}, ${k.name}: going there`);
    await P.stand(m); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); P.settle?.(); for (let q = 0; q < 3; q++) await run();
    o.there = Math.round((performance.now() - t0) / 1000); const t = WAYS.map(() => [[], []]);
    try {
      for (let r = 0; r < ROUNDS + 1; r++) for (let j = 0; j < WAYS.length; j++) { const v = r % 2 ? WAYS.length - 1 - j : j, [, poses, away] = WAYS[v]; say(`Testing… ${i + 1} of ${some.length}, ${k.name}, ${Math.round((100 * (r * WAYS.length + j)) / (WAYS.length * (ROUNDS + 1)))}%`);
        P.tune({ poses }); away?.(true); try { const q = await run(); if (r || quick) t[v][0].push(q[0]), t[v][1].push(q[1]); } finally { away?.(false); } }
    } finally { P.tune({ poses: true }); }
    WAYS.forEach(([name], v) => ((o.all[name] = t[v][0].map(r1)), (o.told[name] = r1(mid(t[v][1])))));
    { // (an empty picture, and the wait for it)
      const l = []; for (let q = 0; q < 9; q++) { await frame(); const a = performance.now(); R.setRenderTarget(null); R.clear(); end(); l.push(performance.now() - a); } o.wait = r1(mid(l)); }
    await keep(out);
  }
  out.walk = { was: [], poses: [] }; await P.stand(some.at(-1).from + 1500); for (let q = 0; P.busy() && q < 9000; q++) P.step(0), await wait(4); P.walk(true, 1);
  for (const poses of quick ? [false, true] : [false, true, true, false, false, true]) { P.tune({ poses }); const pic = []; await frame(); let t1 = performance.now(); const until = t1 + (quick ? 2000 : 9000); while (performance.now() < until) { await frame(); const t = performance.now(), dt = Math.min(0.1, (t - t1) / 1000); if (t - t1 < 28) continue; pic.push(t - t1); t1 = t; say("Testing… walking"); P.onward(dt); P.draw(dt); } out.walk[poses ? "poses" : "was"].push(r1(mid(pic))); }
  P.walk(false); P.tune({ poses: true }); out.took = Math.round((performance.now() - t0) / 1000);
  const saved = await keep(out), sum = (n) => Math.round(places.reduce((a, p) => a + mid(p.all[n]), 0) / places.length); say(`${saved ? "Saved" : "Not saved"}: ${sum("poses")} ms a picture, was ${sum("was")}`);
};
