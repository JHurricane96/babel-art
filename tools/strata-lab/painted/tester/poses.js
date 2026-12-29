// The poses of people and animals are worked out once a picture and read by all who draw them (posed.ts): is the picture the same, point for point, as when each works them out? In every country, walking on, the same moment three ways: each for itself, once, and
// each for itself again (does the page draw a moment the same twice?). Compared are the scene with its shadows, before anything is carried over from one picture to the next, and what tells the brushes how things move. And a fault, to see that it is found: the poses of the picture before.
//   walk.mjs ask --js=tester/poses.js --lite --seed=20261227   (LANDS=new; `const KM`, `SHOTS` in front)
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), R = P.renderer, gl = R.getContext(), L = P.parts, out = [], own = R.setRenderTarget, draws = R.render, D = 1 / 32;
let mover, stale = false; R.setRenderTarget = function (t, ...q) { if (t?.textures?.length === 2 && t.textures[1].type === 1015) mover = t; return own.call(R, t, ...q); }; R.render = function (s, c) { if (stale && s.name === "poses") return; return draws.call(R, s, c); };
const read = (t, i = 0) => { if (t.samples) { const h = new Uint16Array(t.width * t.height * 4); R.readRenderTargetPixels(t, 0, 0, t.width, t.height, h); return h; } const d = new Float32Array(t.width * t.height * 4); own.call(R, t); gl.readBuffer(36064 + i); gl.readPixels(0, 0, t.width, t.height, gl.RGBA, gl.FLOAT, d); gl.readBuffer(36064); own.call(R, null); return d; };
// (a moment drawn, and time put back to before it)
const shot = (poses, bad = false) => { P.tune({ poses }); P.draw(D), P.draw(-D); stale = bad; L.light.stale = true; P.draw(D); const o = [read(L.dev().main), read(mover, 0), read(mover, 1)]; stale = false; P.draw(-D); return o; };
const off = (a, b) => a.map((x, i) => { let n = 0; for (let k = 0; k < x.length; k += 4) if (x[k] !== b[i][k] || x[k + 1] !== b[i][k + 1] || x[k + 2] !== b[i][k + 2] || x[k + 3] !== b[i][k + 3]) n++; return n; }), much = (a, b) => { let m = 0; for (let k = 0; k < a.length; k++) if (k % 4 < 3 && a[k] !== b[k]) m = Math.max(m, Math.abs(tone(a[k]) - tone(b[k]))); return m; }, tone = (v) => { const e = (v >> 10) & 31, m = v & 1023; return 255 * Math.min(1, Math.max(0, (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m))) ** (1 / 2.2); }, some = (a) => { let n = 0; for (let k = 0; k < a[1].length; k += 4) if (a[1][k] || a[1][k + 1] || a[2][k]) n++; return n; };
let bad = 0, twice = 0, found = 0, looks = 0;
for (const km of typeof KM === "undefined" ? P.countries().map((k) => (k.from + 0.45 * (k.to - k.from)) / 1000) : KM) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 9000; k++) P.step(0), await rest(); P.settle(); for (let k = 0; k < 6; k++) P.step(1 / 30), P.draw(1 / 30);
  for (let i = 0; i < (typeof SHOTS === "undefined" ? 3 : SHOTS); i++) {
    for (let k = 0; k < 8; k++) P.step(1 / 30); P.draw(1 / 30);
    const a = shot(false), b = shot(true), c = shot(false), e = shot(true, true), d = off(a, b), t = off(a, c), f = off(a, e); looks++; if (d.some(Boolean)) bad++; if (t.some(Boolean)) twice++; if (f[1]) found++;
    out.push(`${km.toFixed(1)} km: ${some(a)} points move; differ: scene ${d[0]} (by at most ${much(a[0], b[0]).toFixed(1)} of 255), flow ${d[1]}, shift ${d[2]}; the same twice: ${t.join(", ")}; the poses of the picture before: ${f.join(", ")}`);
  }
}
R.setRenderTarget = own; R.render = draws;
return out.join("\n") + `\n${looks} moments: ${bad} differ, ${twice} between twice the same; the fault is found in ${found}`;
