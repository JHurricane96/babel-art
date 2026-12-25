// A question for walk.mjs ask (put by run.mjs, which sets O): does the sand on the wind (drift.ts) go on evenly from one frame to the next, or do its streams jump? The sand alone before black, at fixed
// moments, looking four ways, and one thing moving at a time: the walker ("view") or the streams ("went"). The number is how far a frame is from the middle between the one before and the one after, per 100 of the sand's own light.
// Even: view under 3, went under 6. The fault the owner saw on 2026-12-25 (bends whose length went by the view, counted from tens of kilometres away) gave up to 30.
const o = { at: [19.2], up: 0, turns: [0, 90, 180, 270], times: [40, 55], n: 5, ...O };
const D = P.parts.drift, dev = P.parts.dev(), st = P.style(), r = st.st.r, c = document.getElementById("view"), W = c.width, H = c.height, cam = P.parts.cam, scene = D.mesh.parent, U = D.mesh.material.uniforms, rest = () => new Promise((f) => setTimeout(f, 2));
const SP = [6.5, 11, 21], BOX = [130, 520, 2100], G = 0.65, Y = Math.round(H * (o.up ? 0.9 : 0.52)), out = {}, bad = [];
const on = async (n) => { for (let i = 0; i < n; i++) { P.step(1 / 30); P.quiet(true); P.draw(1 / 30); P.quiet(false); if (i % 8 === 0 || P.busy()) await rest(); } };
const alone = () => { const kids = scene.children.map((k) => [k, k.visible]), bg = scene.background, old = r.getRenderTarget(), col = r.getClearColor(U.low.value.clone()), al = r.getClearAlpha(), a = new Uint8Array(W * Y * 4);
  for (const [k] of kids) k.visible = k === D.mesh; scene.background = null; r.setClearColor(0x000000, 1); r.setRenderTarget(dev.out); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(dev.out, 0, 0, W, Y, a);
  r.setClearColor(col, al); for (const [k, v] of kids) k.visible = v; scene.background = bg; r.setRenderTarget(old); return a; };
for (const km of o.at) {
  await go(km); if (o.up) Object.assign(P.rise, { to: o.up, t: 0, stay: 1e9 }); P.walk(true, 1); await on(o.up ? 150 : 45); P.walk(false);
  if (!D.mesh.visible) { out[km] = "no sand on the wind here"; continue; }
  for (const turn of o.turns) {
  const pos = cam.position.clone(), faced = cam.quaternion.clone(), yaw = P.where().yaw + (turn * Math.PI) / 180, dx = (Math.sin(yaw) * 1.07) / 30, dz = (-Math.cos(yaw) * 1.07) / 30, B = U.blow.value, was = [U.windT.value, U.gust.value, U.went.value.map((v) => v.clone())], mod = (g, x) => ((g % x) + x) % x, said = {};
  cam.rotateOnWorldAxis(pos.clone().set(0, 1, 0), (-turn * Math.PI) / 180);
  const set = (T, a, b) => { cam.position.set(pos.x + dx * a, pos.y, pos.z + dz * a); cam.updateMatrixWorld(); U.gust.value = G; U.windT.value = T + b / 30; U.went.value.forEach((v, k) => { const g = SP[k] * (0.7 + 0.6 * G) * (T + b / 30); v.set(mod(B.x * g, BOX[k]), mod(B.y * g, BOX[k])); }); };
  for (const [how, most] of [["view", 3], ["went", 6]]) { let u = 0, m = 0;
    for (const T of o.times) { let a, b; for (let i = 0; i < o.n; i++) { set(T, how === "went" ? 0 : i, how === "view" ? 0 : i); const e = alone(); if (i > 1) for (let k = 0; k < e.length; k += 12) (u += Math.abs(b[k] - 0.5 * (a[k] + e[k]))), (m += b[k]); a = b; b = e; } await rest(); }
    said[how] = +((100 * u) / Math.max(m, 1)).toFixed(2); said.light = Math.round(m / (W * Y * o.times.length)); if (m > 1e4 && said[how] > most) bad.push(`${km} km, turned ${turn}, ${how}: ${said[how]}`); }
  cam.position.copy(pos); cam.quaternion.copy(faced); U.windT.value = was[0]; U.gust.value = was[1]; U.went.value.forEach((v, k) => v.copy(was[2][k]));
  (out[km] ??= {})[turn] = said; }
  if (o.up) Object.assign(P.rise, { to: 0, now: 0, t: 1e9 });
}
return { sand: out, ok: !bad.length, ...(bad.length ? { jumps: bad } : {}) };
