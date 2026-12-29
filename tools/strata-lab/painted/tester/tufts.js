// The grass drawn nearest first, and with the sun told once to each tuft (Grass.single): is the picture the same? In every country the same moment, looking three ways: as it was, twice; nearest first; the sun once a tuft; and a fault, to see that it is found: the sun of tufts that are not theirs.
// Of 10,000 points of the picture: how many differ by more than 2, 8 and 24 of 255, and the most. And how long a picture takes.
//   walk.mjs ask --js=tester/tufts.js --lite --seed=20261227 --patient   (LANDS=new; `const KM` and `TURNS`, radians, in front)
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), out = [], L = P.parts, R = P.renderer, gl = R.getContext(), c = R.domElement, px = new Uint8Array(4), G = L.grass;
const pen = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }).getContext("2d", { willReadFrequently: true });
const shot = (nearFirst, tufts, by = 0) => { P.tune({ nearFirst, tufts }); const own = G.shine; if (by) G.shine = function (r, e) { const had = G.rings.map((q) => q.picks.image.data); G.rings.forEach((q) => { const n = Math.max(1, q.g.instanceCount), a = q.pick.array; q.picks.image.data = a.map((v, i) => (i < n ? a[(i + by) % n] : v)); q.picks.needsUpdate = true; }); own.call(this, r, e); G.rings.forEach((q, i) => { q.picks.image.data = had[i]; q.picks.needsUpdate = true; }); }; for (let k = 0; k < 4; k++) P.draw(0); pen.drawImage(c, 0, 0); delete G.shine; return pen.getImageData(0, 0, c.width, c.height); };
const unlike = (a, b) => { const n = [0, 0, 0]; let most = 0; for (let q = 0; q < a.data.length; q += 4) { const d = Math.max(Math.abs(a.data[q] - b.data[q]), Math.abs(a.data[q + 1] - b.data[q + 1]), Math.abs(a.data[q + 2] - b.data[q + 2])); [2, 8, 24].forEach((v, i) => d > v && n[i]++); most = Math.max(most, d); } return n.map((v) => ((40000 * v) / a.data.length).toFixed(1)).concat(most).join("/"); };
const took = (nearFirst, tufts) => { P.tune({ nearFirst, tufts }); P.draw(0), P.draw(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let k = 0; k < 4; k++) P.draw(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return Math.round((performance.now() - t) / 4); };
for (const km of typeof KM === "undefined" ? P.countries().map((k) => (k.from + 0.45 * (k.to - k.from)) / 1000) : KM) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 9000; k++) P.step(0), await rest(); P.settle(); for (let k = 0; k < 8; k++) P.step(1 / 30), P.draw(1 / 30), await rest();
  if (!G.tufts) continue;
  const yaw = P.eye.yaw;
  for (const by of typeof TURNS === "undefined" ? [0] : TURNS) { P.eye.yaw = yaw + by; for (let k = 0; k < 6; k++) P.draw(1 / 30), await rest();
    const a = shot(false, false), b = shot(false, false), n = shot(true, false), s = shot(true, true), f = shot(true, true, 97);
    out.push(`${km.toFixed(1)} km, ${by}: ${G.tufts} tufts; twice ${unlike(a, b)} | nearest first ${unlike(b, n)} | sun once a tuft ${unlike(b, s)} | fault ${unlike(b, f)} | ms ${took(false, false)} ${took(true, false)} ${took(true, true)}`);
    if (!by) for (const [k, i] of [["was", b], ["tuft", s]]) pen.putImageData(i, 0, 0), (pictures[`${km.toFixed(0)}-${k}`] = pen.canvas.toDataURL().split(",")[1]); }
  P.eye.yaw = yaw;
}
return out.join("\n");
