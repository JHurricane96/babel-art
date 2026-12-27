// The ground painted once for each point (once.ts) against painted for every triangle and sample, as it was: is it the same picture, standing; and does it flicker any more than that, walking? In the scene, before the brushes, and on the screen: the share
// of the points that differ by more than 12 of 255, and by how much on average; beside it what 5 cm to one side change. Then frame after frame of a walk: how much a point goes to and fro (a frame against the mean of the one before and the one after), on
// average and the share over 20; and without samples at the edges, which must be found worse.
//   walk.mjs ask --js=tester/once.js [--lite] --seed=20261227 --out=X   (LANDS=new; `const KM`, `FRAMES`, `PACE` in front; pictures: X-KM-once.png, X-KM-was.png)
const at = typeof KM === "undefined" ? [5.2, 14.9, 23.5, 27.5, 43.1] : KM, N = typeof FRAMES === "undefined" ? 12 : FRAMES, pace = typeof PACE === "undefined" ? 1 : PACE;
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), out = [], R = P.renderer, c = R.domElement, L = P.parts, samples = L.dev().main.samples;
const sheet = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }), pen = sheet.getContext("2d", { willReadFrequently: true });
const keep = (n, d) => { pen.putImageData(new ImageData(d, c.width, c.height), 0, 0); pictures[n] = sheet.toDataURL().split(",")[1]; };
const tones = Float32Array.from({ length: 65536 }, (_, v) => { const e = (v >> 10) & 31, m = v & 1023; return 255 * Math.min(1, Math.max(0, (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m))) ** (1 / 2.2); });
const shot = (once, n = 2) => { P.tune({ once }); for (let k = 0; k < n; k++) P.draw(0); pen.drawImage(c, 0, 0); const t = L.dev().main, d = new Uint16Array(t.width * t.height * 4); R.readRenderTargetPixels(t, 0, 0, t.width, t.height, d); return [pen.getImageData(0, 0, c.width, c.height).data, Float32Array.from(d, (v) => tones[v])]; };
const differ = (a, b) => { let n = 0, s = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); s += d; if (d > 12) n++; } return `${((400 * n) / a.length).toFixed(2)}% (${((4 * s) / a.length).toFixed(2)})`; };
const flutter = (l) => { let n = 0, s = 0, m = 0; for (let k = 1; k < l.length - 1; k++) for (let i = 1; i < l[k].length; i += 4) { const d = Math.abs(l[k][i] - (l[k - 1][i] + l[k + 1][i]) / 2); s += d; m++; if (d > 20) n++; } return `${(s / m).toFixed(3)}, ${((100 * n) / m).toFixed(2)}%`; };
for (const km of at) {
  await P.stand(km * 1000); const t = performance.now(); for (let k = 0; (P.busy() || k < 30) && performance.now() - t < 40000; k++) P.step(0), await rest(); P.settle(); for (let k = 0; k < 4; k++) P.step(0), P.draw(1 / 30), await rest(20);
  shot(true); const a = shot(true), b = shot(false); keep(`${km}-once`, a[0]), keep(`${km}-was`, b[0]);
  P.eye.x += 0.05; const s = shot(false); P.eye.x -= 0.05;
  const l = [[], [], []]; P.walk(true, pace); for (let k = 0; k < N; k++) { P.step(1 / 30); P.pose?.(1 / 30); while (P.busy()) P.step(0), await rest(); l[0].push(shot(true, 1)[1]); l[1].push(shot(false, 1)[1]); P.tune({ samples: 0 }); l[2].push(shot(false, 1)[1]); P.tune({ samples }); } P.walk(false);
  out.push(`${km}: on the screen ${differ(a[0], b[0])}, in the scene ${differ(a[1], b[1])}; 5 cm to one side ${differ(s[0], b[0])}, ${differ(s[1], b[1])}. Walking, to and fro: once ${flutter(l[0])}; as it was ${flutter(l[1])}; without samples ${flutter(l[2])}`);
}
return out.join("\n");
