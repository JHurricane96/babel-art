// A question for walk.mjs ask (put by run.mjs, which sets O): does the sand on the wind (streams.ts on the ground, drift.ts off the crests) go on evenly from one frame to the next, or does it jump? The sand alone: the land with it less the land
// without it, at fixed moments, looking four ways, and one thing moving at a time: the walker ("view") or the sand ("went"). The number is how far a frame is from the middle between the one before and the one after, per 100 of the sand's own light.
// Even: view under 3, went under 6. The fault the owner saw on 2026-12-25 (bends whose length went by the view, counted from tens of kilometres away) gave up to 30.
const o = { at: [0.9], up: 0, turns: [0, 90, 180, 270], times: [40], n: 4, ...O };
const D = P.parts.drift, L = P.parts.land.mesh, dev = P.parts.dev(), st = P.style(), r = st.st.r, c = document.getElementById("view"), W = c.width, H = c.height, cam = P.parts.cam, scene = D.mesh.parent, U = D.mesh.material.uniforms, rest = () => new Promise((f) => setTimeout(f, 2));
const SP = [5.2, 9, 16], ROUND = [4096, 12288, 36864], G = 0.65, Y = Math.round(H * (o.up ? 0.9 : 0.62)), out = {}, bad = [], T1 = new dev.out.constructor(W, H, { type: 1015 }); // (in full numbers: the sand is a small difference between two pictures, and rounded to 256 steps most of it was the rounding)
const on = async (n) => { for (let i = 0; i < n; i++) { P.step(1 / 30); P.quiet(true); P.draw(1 / 30); P.quiet(false); if (i % 8 === 0 || P.busy()) await rest(); } };
const pic = (sand) => { const kids = scene.children.map((k) => [k, k.visible]), old = r.getRenderTarget(), a = new Float32Array(W * Y * 4), s0 = U.sandy.value[0], m0 = U.much.value; U.sandy.value[0] = U.much.value = sand;
  for (const [k] of kids) k.visible = k === L || (k === D.mesh && !!sand) || !!k.isLight; r.setRenderTarget(T1); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(T1, 0, 0, W, Y, a);
  U.sandy.value[0] = s0; U.much.value = m0; for (const [k, v] of kids) k.visible = v; r.setRenderTarget(old); return a; };
const alone = () => { const a = pic(1), b = pic(0), e = new Float32Array(a.length / 4); for (let k = 0; k < e.length; k++) e[k] = 255 * (a[4 * k + 1] - b[4 * k + 1]); return e; };
for (const km of o.at) {
  await go(km); const eye0 = P.eye.up; if (o.up) P.eye.up = o.up; P.walk(true, 1); await on(45); P.walk(false);
  // (so high by the camera itself: with the travelers there the page no longer rises by itself at a walk, and "from 45 m up" was looked at from the ground; found 2026-12-28)
  const high = cam.position.y - P.about().height(cam.position.x + P.origin().x, cam.position.z + P.origin().z); if (o.up && high < 0.8 * o.up) return { ok: false, why: `only ${high.toFixed(0)} m up` };
  if (U.sandy.value[0] < 0.01) { out[km] = "no sand on the wind here"; continue; }
  for (const turn of o.turns) {
    const pos = cam.position.clone(), faced = cam.quaternion.clone(), yaw = P.where().yaw + (turn * Math.PI) / 180, dx = (Math.sin(yaw) * 1.07) / 30, dz = (-Math.cos(yaw) * 1.07) / 30, was = [U.windT.value, [...U.sandy.value]], said = {};
    cam.rotateOnWorldAxis(pos.clone().set(0, 1, 0), (-turn * Math.PI) / 180);
    const set = (T, a, b) => { cam.position.set(pos.x + dx * a, pos.y, pos.z + dz * a); cam.updateMatrixWorld(); U.windT.value = T + b / 30; SP.forEach((v, k) => (U.sandy.value[k + 1] = (v * (0.7 + 0.6 * G) * (T + b / 30)) % ROUND[k])); };
    for (const [how, most] of [["view", 3], ["went", 6]]) { let u = 0, m = 0;
      for (const T of o.times) { let a, b; for (let i = 0; i < o.n; i++) { set(T, how === "went" ? 0 : i, how === "view" ? 0 : i); const e = alone(); if (i > 1) for (let k = 0; k < e.length; k += 3) (u += Math.abs(b[k] - 0.5 * (a[k] + e[k]))), (m += Math.abs(b[k])); a = b; b = e; await rest(); } }
      said[how] = +((100 * u) / Math.max(m, 1e-6)).toFixed(2); said.light = +(m / ((W * Y * o.times.length * (o.n - 2)) / 3)).toFixed(2); if (said.light > 0.2 && said[how] > most) bad.push(`${km} km, turned ${turn}, ${how}: ${said[how]}`); }
    cam.position.copy(pos); cam.quaternion.copy(faced); cam.updateMatrixWorld(); U.windT.value = was[0]; was[1].forEach((v, k) => (U.sandy.value[k] = v));
    (out[km] ??= { high: Math.round(high) })[turn] = said;
  }
  P.eye.up = eye0;
}
T1.dispose(); return { sand: out, ok: !bad.length, ...(bad.length ? { jumps: bad } : {}) };
