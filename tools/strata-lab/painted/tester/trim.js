// Is anything missing that would be seen, now that only the trees, low things and tufts inside the picture are drawn (`Wood.trim`, `Grass.choose` in plants.ts)? The same moment drawn so and with all of them, value for value, as the view turns and walks:
// walk.mjs ask --js=tester/trim.js --seed=20261225 --w=480 --h=246 "--with=&further=2.4&fine=1". No value may differ, but for as many as two pictures drawn alike differ by (last figure: the grass grows by the clock).
// Kilometres of the day, and for each how far one turns (radians) and walks (m) before each look.
const PLACES = [2.9, 4.1, 4.74, 12.6, 38.8].map((km) => [km, [[0, 0], [0.4, 6], [0, 14], [0.01, 0.9], [-0.9, 8], [0.02, 0.3]]]);
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), R = P.renderer, gl = R.getContext(), out = [], W = [P.wood(), P.low()], say = (s) => { out.push(s); console.error(s); };
const G = P.parts.grass, tufts = () => G.rings.reduce((n, q) => n + q.g.instanceCount, 0), grassAll = () => { for (const q of G.rings) { const n = q.has.length * q.o.per; for (let i = 0; i < n; i++) q.pick.array[i] = i; q.g.instanceCount = n; q.pick.clearUpdateRanges(); q.pick.needsUpdate = true; } };
const scene = P.parts.dev().main, all = Object.getPrototypeOf(W[0]).trim;
const pic = () => { const w = scene.width, h = scene.height, a = new Uint8Array(w * h * 4), o = P.parts.dev().out; R.readRenderTargetPixels(o, 0, 0, w, h, a); return a; };
const st = P.style(); 
for (const [km, moves] of PLACES) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 3000; k++) P.step(0), await rest(); P.settle?.(); st.draw = () => ""; P.draw(1 / 60); P.draw(0);
  for (const [turn, on] of moves) {
    P.eye.yaw += turn; P.eye.x += Math.sin(P.eye.yaw) * on; P.eye.z += Math.cos(P.eye.yaw) * on;
    if (Math.abs(on) > 2 || Math.abs(turn) > 0.05) for (let k = 0; k < 4; k++) P.draw(0), pic(), await rest(20);
    P.draw(0); const a = pic(), ga = tufts(), ta = R.info.render.triangles, n = W.map((w) => [...w.kinds.values()].reduce((s, k) => s + k.meshes.reduce((q, m) => q + (m?.shown ?? m?.list ?? []).length, 0), 0));
    for (const w of W) w.trim = () => {}, [...w.kinds.values()].forEach((k) => k.meshes.forEach((m) => m && m.shown && w.tell(m, true)));
    G.choose = grassAll;
    P.draw(0); const c = pic(); P.draw(0); const b = pic(), tb = R.info.render.triangles, gb = tufts(), nb = W.map((w) => [...w.kinds.values()].reduce((s, k) => s + k.meshes.reduce((q, m) => q + (m?.list ?? []).length, 0), 0));
    for (const w of W) delete w.trim; delete G.choose; for (const q of G.rings) q.anew = true; let d = 0, most = 0, e2 = 0; for (let i = 0; i < a.length; i++) if (b[i] !== c[i]) e2++; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) d++; most = Math.max(most, e); }
    say(`${km} turned ${turn}, ${on} m on: ${(ta / 1e6).toFixed(2)} M for ${(tb / 1e6).toFixed(2)}; trees ${n[0]} of ${nb[0]}, low ${n[1]} of ${nb[1]}, tufts ${ga} of ${gb}; ${d} values differ, by ${most} at most (${e2} between two of the same, all drawn)`);
  }
  delete st.draw;
}
return out.join("\n");
