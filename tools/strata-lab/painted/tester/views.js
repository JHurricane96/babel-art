// A question for walk.mjs ask (put by run.mjs, which sets O): whole pictures of the page as it is (brushes, party, animals, its own camera), to be looked at by eye.
// at: [[km, up, aside, pace, pitch], ...]; up undefined or null: the page's own camera; aside: so much beside where the view goes (radians); walked at `pace` (1) for `secs` before the picture. Each place is come to as by the bar.
// Sheets of `per` pictures, two beside each other, `w` points wide each; what is said: how high above the land, whether the camera lies under the land, how long till the first picture.
const o = { at: [], secs: 1.5, w: 1129, per: 6, name: "views", ...O }, c = document.getElementById("view"), out = [], rest = (n = 0) => new Promise((f) => setTimeout(f, n)), got = [];
for (const [km, up, aside = 0, pace = 1, pitch] of o.at) {
  const t0 = performance.now(); P.walk(false); P.eye.up = 1.7; void P.seek(km * 1000); for (let k = 0; k < 6000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200) break; }
  const came = performance.now() - t0; if (up != null) { P.eye.up = up; if (up > 6) P.pose?.(9); } let yaw;
  P.walk(true, pace); for (let k = 0; k < 30 * o.secs; k++) { const t = performance.now(); if (yaw !== undefined) P.eye.yaw -= yaw; P.step(1 / 30); yaw = aside; P.eye.yaw += aside; if (pitch !== undefined) P.eye.pitch = pitch; P.draw(1 / 30); await rest(Math.max(0, 33 - performance.now() + t)); }
  const q = document.createElement("canvas"); q.width = o.w; q.height = Math.round((o.w * c.height) / c.width); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); P.walk(false);
  const w = P.where(), p = P.parts.cam.position, l = `${(w.day / 1000).toFixed(2)} km, ${(p.y - P.parts.grids.height(p.x, p.z)).toFixed(1)} m up${aside ? `, aside ${aside}` : ""}${pace > 1 ? `, ${pace}x` : ""}, ${document.getElementById("place").textContent}`;
  got.push([l, q]); out.push(`${l}; there after ${came.toFixed(0)} ms`);
}
for (let n = 0; n * o.per < got.length; n++) { const g0 = got.slice(n * o.per, (n + 1) * o.per), h = g0[0][1].height, s = document.createElement("canvas"); s.width = 2 * o.w; s.height = h * Math.ceil(g0.length / 2); const g = s.getContext("2d"); g0.forEach(([l, q], i) => { const x = (i % 2) * o.w, y = (i >> 1) * h; g.drawImage(q, x, y); g.font = "17px sans-serif"; g.fillStyle = "#fff"; g.fillRect(x, y, 480, 23); g.fillStyle = "#000"; g.fillText(l, x + 4, y + 17); }); window.pictures[`${o.name}${n}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; }
return out.join("\n");
