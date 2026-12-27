// A question for walk.mjs ask (put by run.mjs, which sets O): whole pictures of the page as it is (brushes, party, animals, its own camera), to be looked at by eye.
// at: [[km, up, aside, pace, pitch, weather], ...]; up undefined or null: the page's own camera; aside: so much beside where the view goes (radians); walked at `pace` (1) for `secs` before the picture. Each place is come to as by the bar.
// Sheets of `per` pictures, two beside each other, `w` points wide each; what is said: how high the camera is above the land where the walker is, how long till the first picture.
const o = { at: [], secs: 1.5, w: 1129, per: 6, name: "views", ...O }, c = document.getElementById("view"), out = [], got = [];
// (by messages and not by the clock: in a tab out of view a browser lets a clock ring once a second only, and a second and a half of walking took a minute)
// (weather, for all or for one place: ("storm": what falls is the country's own, rain, snow or sand))
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
// (and the page's own clocks go by messages too while this runs: a jump waits by them several times, and in a tab long out of view a browser rings them once a minute: jumps took over 110 s, and never came to their end)
const bell = window.setTimeout, hush = window.clearTimeout, off = new Set(); let rung = 0; window.setTimeout = (f, n = 0, ...a) => { if (n > 1000 || typeof f !== "function") return bell.call(window, f, n, ...a); const id = -++rung; void rest(n).then(() => off.delete(id) || f(...a)); return id; }; window.clearTimeout = (id) => (id < 0 ? void off.add(id) : hush.call(window, id));
for (const [km, up, aside = 0, pace = 1, pitch, weather = o.weather] of o.at) {
  if (weather) P.set({ weather });
  const t0 = performance.now(); P.walk(false); P.eye.up = 1.7; void P.seek(km * 1000); let there = false; for (let k = 0; performance.now() - t0 < (o.wait ?? 110) * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200) { there = true; break; } }
  // (till then the page itself shows its loading note and draws nothing: what a check draws under it nobody sees)
  if (!there) { out.push(`${km} km: NOT there, no picture`); continue; }
  const came = performance.now() - t0; if (up != null) { P.eye.up = up; if (up > 6) P.pose?.(9); } let yaw;
  P.walk(true, pace); for (let k = 0; k < 30 * o.secs; k++) { const t = performance.now(); if (yaw !== undefined) P.eye.yaw -= yaw; P.step(1 / 30); yaw = aside; P.eye.yaw += aside; if (pitch !== undefined) P.eye.pitch = pitch; P.draw(1 / 30); await rest(Math.max(0, 33 - performance.now() + t)); }
  const q = document.createElement("canvas"); q.width = o.w; q.height = Math.round((o.w * c.height) / c.width); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); P.walk(false);
  const w = P.where(), p = P.parts.cam.position, l = `${(w.day / 1000).toFixed(2)} km, ${(p.y - P.parts.grids.height(w.x, w.z)).toFixed(1)} m up${aside ? `, aside ${aside}` : ""}${pace > 1 ? `, ${pace}x` : ""}, ${document.getElementById("place").textContent}`;
  got.push([l, q]); out.push(`${l}; there after ${came.toFixed(0)} ms`);
}
for (let n = 0; n * o.per < got.length; n++) { const g0 = got.slice(n * o.per, (n + 1) * o.per), h = g0[0][1].height, s = document.createElement("canvas"); s.width = 2 * o.w; s.height = h * Math.ceil(g0.length / 2); const g = s.getContext("2d"); g0.forEach(([l, q], i) => { const x = (i % 2) * o.w, y = (i >> 1) * h; g.drawImage(q, x, y); g.font = "17px sans-serif"; g.fillStyle = "#fff"; g.fillRect(x, y, 480, 23); g.fillStyle = "#000"; g.fillText(l, x + 4, y + 17); }); window.pictures[`${o.name}${n}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; }
window.setTimeout = bell; window.clearTimeout = hush; await new Promise((f) => bell(f, 50)); ch.port1.close();
return out.join("\n");
