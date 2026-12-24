// A question for walk.mjs ask (put by run.mjs, which sets O): the herds round a place, each looked at from several distances with nobody moving. For each: how many points its bodies take, how many
// its reflections (the same picture with and without them, so it says what is SEEN of them), and a picture of it, large. A herd whose reflections are there at one distance and not at another is a fault.
const o = { at: [10.3], far: [240, 160, 110, 75, 50, 32, 18], lead: 6, most: 4, reach: 420, only: "", wet: false, w: 380, h: 250, up: 1.7, ...O };
const c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n)), canvas = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; }, out = [], t = canvas(c.width, c.height), g = t.getContext("2d", { willReadFrequently: true });
const grab = () => { P.draw(0); P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data; }, apart = (a, b) => { let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 24) n++; return n; };
for (const [i, km] of o.at.entries()) {
  await go(km); P.eye.up = o.up; P.walk(true, 1);
  for (let k = 0; k < o.lead * 30; k++) { P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); } // (drawn without a picture: the page's clock goes on only as it draws, and whoever comes would never have come)
  P.walk(false); P.draw(0); P.calm(true); P.motesOff?.(); P.wood().leaves.mesh.visible = false;
  const O0 = P.origin(), me = { x: P.eye.x, z: P.eye.z }, near = (h) => Math.hypot(h.herd.home.x - O0.x - me.x, h.herd.home.z - O0.z - me.z);
  const mid = (h) => { P.draw(0); const v = h.band.g.getAttribute("s0").array, n = Math.max(1, h.band.g.instanceCount), l = [...Array(n).keys()].map((i) => [v[i * 4], -v[i * 4 + 2]]).sort((p, q) => Math.hypot(p[0] - me.x, p[1] - me.z) - Math.hypot(q[0] - me.x, q[1] - me.z)); return l[n >> 1]; }; // (the middle one of those on the card now: they stray from their home)
  // (wet: only those whose middle one stands in a film of water)
  const inFilm = (h) => { const [x, z] = mid(h); return !!P.parts.grids.film(x + O0.x, z + O0.z); };
  const herds = P.herds.all.filter((h) => h.band.g.instanceCount && near(h) < o.reach && (!o.wet || inFilm(h)) && (!o.only || new RegExp(o.only).test(h.kind))).sort((a, b) => near(a) - near(b)).slice(0, o.most), sheet = canvas(o.far.length * o.w, Math.max(1, herds.length) * o.h), s = sheet.getContext("2d");
  out.push(`${km} km ${document.getElementById("place").textContent}: ${P.herds.all.map((h) => `${h.kind} ${Math.round(near(h))} m${h.band.g.instanceCount ? "" : ` NOT DRAWN (${h.herd.animals.length}, since ${h.since?.toFixed(1)}, until ${h.until?.toFixed(1)}, soft ${h.soft})`}`).join(", ")}`);
  if (!herds.length) continue;
  for (const [r, h] of herds.entries()) {
    const a = h.herd.animals.map((q) => q.at(0)), [hx, hz] = mid(h), dir = Math.atan2(hx - me.x, hz - me.z), said = [];
    for (const [k, far] of o.far.entries()) {
      // (far 0: from where the walker stands, on the way)
      const d = far || Math.hypot(hx - me.x, hz - me.z).toFixed(0) * 1;
      P.eye.x = hx - Math.sin(dir) * d; P.eye.z = hz - Math.cos(dir) * d; P.eye.yaw = dir; P.eye.pitch = -Math.atan(1.3 / d);
      const look = () => { P.eye.yaw = dir; P.eye.pitch = -Math.atan(1.3 / d); }; look(); P.settle(); P.parts.cam.position.y = -1e4; for (let q = 0; q < (o.draws ?? 6); q++) look(), P.draw(0); const up = P.where().up.toFixed(1); // (set down on the ground there: the page lowers its camera only as time goes on, and these pictures were taken from too high)
      const now = new Uint8ClampedArray(grab()), f = Math.min(1, Math.max(0.09, 34 / d / 1.3)), w = c.width * f, y = c.height / 2, hh = (w * o.h) / o.w;
      s.drawImage(c, (c.width - w) / 2, Math.max(0, y - hh / 2), w, hh, k * o.w, r * o.h, o.w, o.h);
      const hide = (m, off) => m.layers.set(off ? 31 : 0);
      hide(h.band.mirror, true); const dry = new Uint8ClampedArray(grab()); hide(h.band.mesh, true); const none = grab(); hide(h.band.mesh, false); hide(h.band.mirror, false);
      const body = apart(dry, none), mirror = apart(now, dry); said.push(`${d} m (eye ${up} m up) ${body}/${mirror}${body > 60 ? ` = ${((100 * mirror) / body).toFixed(0)}%` : ""}`);
      s.font = "14px sans-serif"; s.fillStyle = "rgba(0,0,0,.6)"; s.fillRect(k * o.w, r * o.h, 260, 18); s.fillStyle = "#fff"; s.fillText(`${h.kind} ${d} m  ${body}/${mirror} up ${up}`, k * o.w + 4, r * o.h + 14); await rest();
    }
    // (how the land lies from the walker to them, and how high they stand over it as they are drawn)
    if (o.lie) { const G = P.parts.grids, y0 = G.height(me.x + O0.x, me.z + O0.z), v = h.band.g.getAttribute("s0").array, f = h.band.g.getAttribute("fade").array, D = Math.hypot(hx - me.x, hz - me.z); out.push(`    land from the walker's feet: ${Array.from({ length: 13 }, (_, i) => { const u = i / 12, x = me.x + (hx - me.x) * u + O0.x, z = me.z + (hz - me.z) * u + O0.z; return `${(u * D).toFixed(0)} m ${(G.height(x, z) - y0).toFixed(2)}${G.film(x, z) ? "w" : ""}`; }).join(", ")}; they stand over it by ${Array.from({ length: Math.min(6, h.band.g.instanceCount) }, (_, i) => (v[i * 4 + 1] - G.height(v[i * 4] + O0.x, O0.z - v[i * 4 + 2])).toFixed(2)).join(" ")}, gone by ${Array.from({ length: Math.min(6, h.band.g.instanceCount) }, (_, i) => f[i].toFixed(1)).join(" ")}, mesh ${h.band.mesh.visible}`); }
    out.push(`  ${h.kind} (${a.length}), points of bodies/reflections: ${said.join(", ")}`);
  }
  P.eye.x = me.x; P.eye.z = me.z; P.calm(false);
  window.pictures[`herds${i}`] = sheet.toDataURL("image/jpeg", 0.75).split(",")[1];
}
return out.join("\n");
