// Is anything missing from the picture, a shadow too, because what is built is left out while it is out of view (works.ts, `placed`)? In every country, looking eight ways, the scene of the same moment (before anything is carried over from one picture to the next: the finished one goes on settling), its shadows drawn anew each time, three times: with all of it drawn, with what is out of view left out, and with all of it again. Not one point may differ; the third
// says that the page draws the same moment the same twice. And that the check finds a fault: once more without what is built, and once without its shadows (two of the eight ways).
//   walk.mjs ask --js=tester/unseen.js [--lite] --seed=20261227   (LANDS=new; `const KM`, `WAYS` in front)
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), w = P.works, R = P.renderer, L = P.parts, out = [];
const built = () => w.all.flatMap((q) => [q.near, q.far, q.caster, ...q.turns, ...q.plainer.map((p) => p.mesh)]).filter(Boolean), shot = () => { let calls = 0; for (let k = 0; k < 2; k++) (L.light.stale = true), P.draw(0), (calls = R.info.render.calls); const t = L.dev().main, d = new Uint16Array(t.width * t.height * 4); R.readRenderTargetPixels(t, 0, 0, t.width, t.height, d); return Object.assign(Float32Array.from(d, (v) => tones[v]), { calls }); };
const tones = Float32Array.from({ length: 65536 }, (_, v) => { const e = (v >> 10) & 31, m = v & 1023; return 255 * Math.min(1, Math.max(0, (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m))) ** (1 / 2.2); });
const off = (a, b) => { let n = 0, most = 0; for (let k = 0; k < a.length; k += 4) { const d = Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])); if (d > 0.5) n++; most = Math.max(most, d); } return [n, most]; };
let bad = 0, twice = 0, found = 0, shades = 0, tried = 0, looks = 0, left = 0;
for (const km of typeof KM === "undefined" ? P.countries().map((k) => (k.from + 0.6 * (k.to - k.from)) / 1000) : KM) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 9000; k++) P.step(0), await rest(); P.settle();
  const yaw = P.eye.yaw, n = typeof WAYS === "undefined" ? 8 : WAYS;
  for (let i = 0; i < n; i++) {
    P.eye.yaw = yaw + (i * 2 * Math.PI) / n; for (const m of built()) m.frustumCulled = true; P.draw(0); P.draw(0);
    const all = built(), cull = (on) => all.forEach((m) => (m.frustumCulled = on));
    cull(false); const a = shot(), t0 = a.calls; cull(true); const b = shot(), t1 = b.calls; cull(false); const a1 = shot(); cull(true);
    const [d, most] = off(a, b), [e, most1] = off(a, a1); looks++; left += t0 - t1;
    let gone = 0, dark = 0; if (i % 4 === 0) { const up = all.filter((m) => m.visible), throwing = all.filter((m) => m.castShadow); for (const m of up) m.visible = false; gone = off(a, shot())[0]; for (const m of up) m.visible = true; for (const m of throwing) m.castShadow = false; dark = off(a, shot())[0]; for (const m of throwing) m.castShadow = true; tried++; if (gone) found++; if (dark) shades++; }
    if (d) bad++; if (e) twice++;
    if (d || e || i % 4 === 0) out.push(`${km.toFixed(1)} km, way ${i}: ${d} points differ (at most ${most.toFixed(1)}); the same twice: ${e} (${most1.toFixed(1)})${i % 4 === 0 ? `; with all that is built away ${gone}, with its shadows away ${dark}` : ""}; ${t0 - t1} fewer draws`);
  }
  P.eye.yaw = yaw;
}
return out.join("\n") + `\n${looks} looks: ${bad} differ with what is out of view left out, ${twice} between twice the same; with what is built away ${found} of ${tried} differ, with only its shadows away ${shades}; ${left} draws saved in all`;
