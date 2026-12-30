// A question for walk.mjs ask (put by run.mjs, which sets O): a picture from places of the day toward places of the world (as shores.ts names them): "spots": [[km, x, z], ...]; "up": how high the eye.
const o = { spots: [], up: [1.7], w: 800, ...O };
const c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), out = [], rows = [];
for (const [km, x, z] of o.spots) {
  await go(km); for (let k = 0; k < 90; k++) { P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); }
  const w = P.where(), az = Math.atan2(x - w.x, z - w.z), d = Math.hypot(x - w.x, z - w.z), G = P.parts.grids, pics = [];
  for (const up of o.up) { P.eye.up = up; P.parts.cam.position.y = -1e4; const s = up > 5 ? 1 : 0; for (let k = 0; k < 40; k++) { P.eye.yaw = az; P.eye.pitch = s ? -Math.min(0.6, Math.atan(up / d)) : 0; P.draw(s ? 0.2 : 0); } const q = document.createElement("canvas"); q.width = o.w; q.height = Math.round((o.w * c.height) / c.width); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); pics.push(q); await rest(); }
  P.eye.up = 1.7; rows.push([`${document.getElementById("place").textContent}, ${d.toFixed(0)} m to it`, pics]);
  out.push(`${km} km: the walker at ${w.x.toFixed(0)}, ${w.z.toFixed(0)}, ${d.toFixed(0)} m from it; the land there ${(G.height(x, z) - G.height(w.x, w.z)).toFixed(1)} m over the walker's feet`);
}
const h = rows[0][1][0].height, s = document.createElement("canvas"); s.width = o.w * o.up.length; s.height = h * rows.length; const g = s.getContext("2d"); rows.forEach(([l, p], r) => p.forEach((q, i) => { g.drawImage(q, i * o.w, r * h); g.font = "15px sans-serif"; g.fillStyle = "#fff"; g.fillRect(i * o.w, r * h, 330, 19); g.fillStyle = "#000"; g.fillText(l, i * o.w + 4, r * h + 15); })); window.pictures.spots = s.toDataURL("image/jpeg", 0.8).split(",")[1];
return out.join("\n");
