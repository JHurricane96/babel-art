// A question for walk.mjs ask (put by run.mjs, which sets O): herds that have just come (they dissolve in over some three seconds): is each a thin whole, or only its outline, with holes in it?
// Walks on without a picture till one comes, sets the eye down before it, and takes it at some moments of its coming, then whole. Nobody moves meanwhile but the clock.
const o = { at: [10.3], far: 16, moments: [0.25, 0.5, 0.75, 1], most: 2, secs: 90, pace: 6, w: 480, h: 300, only: "", ...O };
const c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), out = [], rows = [];
for (const km of o.at) {
  await go(km); P.motesOff?.(); P.wood().leaves.mesh.visible = false; P.walk(true, o.pace); const had = new Set(P.herds.all); let n = 0;
  for (let k = 0; k < o.secs * 30 && n < o.most; k++) {
    P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest();
    const h = P.herds.all.find((q) => !had.has(q) && q.soft && (!o.only || new RegExp(o.only).test(q.kind))); for (const q of P.herds.all) had.add(q); if (!h) continue;
    P.walk(false); const yaw0 = P.eye.yaw, half = Math.atan(Math.tan((P.parts.cam.fov * Math.PI) / 360) * c.width / c.height), me = { x: P.eye.x, z: P.eye.z }, pics = [], fades = []; n++;
    const mid = () => { const v = h.band.g.getAttribute("s0").array, m = Math.max(1, h.band.g.instanceCount), l = Array.from({ length: m }, (_, i) => [v[i * 4], -v[i * 4 + 2]]); return l[m >> 1]; }, f = h.band.g.getAttribute("fade").array;
    for (let q = 0, i = 0; q < 150 && i < o.moments.length; q++) {
      P.eye.x = me.x; P.eye.z = me.z; const there = 1 - f[0], look = h.band.g.instanceCount && (q > 3) && there >= o.moments[i] - 0.02;
      if (look) { const [x, z] = mid(), az = Math.atan2(x - me.x, z - me.z), d = Math.min(o.far, Math.hypot(x - me.x, z - me.z)); P.eye.x = x - Math.sin(az) * d; P.eye.z = z - Math.cos(az) * d; P.parts.cam.position.y = -1e4;
        for (let r = 0; r < 4; r++) (P.eye.yaw = az), (P.eye.pitch = -0.06), P.draw(0);
        const t = document.createElement("canvas"); t.width = o.w; t.height = o.h; const s = 0.62; t.getContext("2d").drawImage(c, (c.width * (1 - s)) / 2, (c.height - (c.width * s * o.h) / o.w) / 2, c.width * s, (c.width * s * o.h) / o.w, 0, 0, o.w, o.h); pics.push(t); fades.push(there.toFixed(2)); i++; P.eye.x = me.x; P.eye.z = me.z; }
      P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); await rest();
    }
    out.push(`${km} km: ${h.kind} (${h.herd.animals.length}), ${Math.round(Math.hypot(...((m) => [m[0] - me.x, m[1] - me.z])(mid())))} m from the walker as it came, ${((m) => { const a = Math.atan2(m[0] - me.x, m[1] - me.z) - yaw0; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < half ? "IN VIEW" : "out of view"; })(mid())}; there by ${fades.join(", ")}`); if (pics.length) rows.push([`${km} ${h.kind}`, pics, fades]); P.walk(true, o.pace);
  }
  if (!n) out.push(`${km} km: nobody came in ${o.secs} s`); P.walk(false);
}
if (rows.length) { const s = document.createElement("canvas"); s.width = o.w * o.moments.length; s.height = o.h * rows.length; const g = s.getContext("2d"); rows.forEach(([l, p, f], r) => p.forEach((q, i) => { g.drawImage(q, i * o.w, r * o.h); g.font = "14px sans-serif"; g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(i * o.w, r * o.h, 200, 18); g.fillStyle = "#fff"; g.fillText(`${l} there by ${f[i]}`, i * o.w + 4, r * o.h + 14); })); window.pictures.arriving = s.toDataURL("image/jpeg", 0.8).split(",")[1]; }
return out.join("\n");
