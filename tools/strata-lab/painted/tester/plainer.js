// Does what is built look the same from far off with fewer triangles (plainer.ts)? Each such thing (the seven of most triangles; `const MOST`) by itself before the sky, from the very distance at which each of its plainer versions comes in: that version against
// the finest one. Of the points where the thing stands: how many differ by more than 12 of 255, and by how much on average; in the finished picture, and in the scene before the brushes. Beside it the same with the finest one
// seen from 0.3 of a point further to the side (what a step or a breath of the camera changes), and with the next plainer version, which must be found.
//   walk.mjs ask --js=tester/plainer.js [--lite] --seed=20261227 --out=X   (LANDS=new; `const KM` in front: kilometres to stand at, for what is built round there; pictures: X-NAME-CUBE.png, plainer and finest)
const at = typeof KM === "undefined" ? [13.5] : KM, SIDES = typeof TURNS === "undefined" ? [0.4] : TURNS;
const rest = (t = 4) => new Promise((f) => setTimeout(f, t)), out = [], R = P.renderer, w = P.works, c = R.domElement, scene = w.group.parent, L = P.parts;
const sheet = Object.assign(document.createElement("canvas"), { width: c.width * 2, height: c.height }), pen = sheet.getContext("2d", { willReadFrequently: true });
const half = (v) => { const e = (v >> 10) & 31, m = v & 1023; return (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m); }, tone = (v) => 255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2);
const shot = (x = 0) => { P.draw(0); pen.drawImage(c, x, 0); const t = L.dev().main, d = new Uint16Array(t.width * t.height * 4); R.readRenderTargetPixels(t, 0, 0, t.width, t.height, d); return [pen.getImageData(x, 0, c.width, c.height).data, Float32Array.from(d, (v) => tone(half(v)))]; };
const by = (a, b, i) => Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
const share = (a, b, none) => [0, 1].map((k) => { let n = 0, m = 0, s = 0; for (let i = 0; i < b[k].length; i += 4) { if (by(b[k], none[k], i) < 6 && by(a[k], none[k], i) < 6) continue; const d = by(a[k], b[k], i); n++; s += d; if (d > 12) m++; } return `${((100 * m) / Math.max(1, n)).toFixed(1)}% (${(s / Math.max(1, n)).toFixed(1)})`; }).join(" and ");
for (const km of at) {
  await P.stand(km * 1000); const t = performance.now(); for (let k = 0; (P.busy() || k < 30) && performance.now() - t < 40000; k++) P.step(0), await rest(); P.settle(); w.settle(); P.draw(1 / 30);
  const kept = scene.children.map((o) => [o, o.visible]), eye = { ...P.eye };
  for (const [o] of kept) o.visible = o === w.group || o === L.sky || o.isLight || o.type === "Object3D";
  const size = (q) => q.near.geometry.index.count, things = w.all.filter((q) => q.plainer.length).sort((a, b) => size(b) - size(a)).slice(0, typeof MOST === "undefined" ? 7 : MOST), parts = (q) => [q.near, q.far, q.caster, ...q.turns, ...q.plainer.map((p) => p.mesh)].filter(Boolean);
  for (const q of things) {
    const only = (v) => { for (const o of w.all) for (const m of parts(o)) m.visible = m === v; }, name = q.site.kind.replace(/\W/g, "").slice(0, 14) + w.all.indexOf(q);
    // (each of them drawn wholly, whatever the distance)
    const full = (v) => { v.x = 1; v.y = -30; v.z = 0; };
    for (const [i, p] of q.plainer.entries()) for (const [s, az] of SIDES.entries()) {
      const d = q.reach + 3 * p.q * w.points + 5; if (d > q.fine) { if (!s) out.push(`${name}, cubes ${p.q} m: never drawn, it would come in at ${d.toFixed(0)} m and the far form does at ${q.fine.toFixed(0)} m; ${q.plainer.length} plainer in all, ${(size(q) / 3000).toFixed(0)}k triangles`); continue; }
      const mid = q.near.geometry.boundingSphere.center, X = mid.x - Math.sin(az) * d, Z = mid.z + Math.cos(az) * d;
      P.eye.x = X; P.eye.z = -Z; P.eye.yaw = az; P.eye.pitch = 0; P.draw(0); P.eye.pitch = Math.max(-0.7, Math.min(0.7, Math.atan2(mid.y - L.cam.position.y, d)));
      full(q.a), full(p.v); const next = q.plainer[i + 1]; if (next) full(next.v);
      only(p.mesh); const a = shot(0); only(q.near); const b = shot(c.width); if (s === 0) pictures[`${name}-${p.q}`] = sheet.toDataURL().split(",")[1];
      only(null); const none = shot(0); let more = "";
      if (next) { only(next.mesh); more = `; the next one ${share(shot(0), b, none)}`; }
      only(q.near); P.eye.yaw += 0.3 / w.points; const side = shot(0); P.eye.yaw -= 0.3 / w.points;
      out.push(`${name}, cubes ${p.q} m, from ${d.toFixed(0)} m, side ${s}: ${(p.mesh.geometry.index.count / 3000).toFixed(0)}k for ${(q.near.geometry.index.count / 3000).toFixed(0)}k triangles: ${share(a, b, none)}; 0.3 of a point to the side ${share(side, b, none)}${more}`);
    }
  }
  Object.assign(P.eye, eye); for (const [o, v] of kept) o.visible = v;
}
return `on the screen and in the scene, points of ${L.dev().main.width}x${L.dev().main.height}\n` + out.join("\n");
