// A question for walk.mjs ask (put by run.mjs, which sets O): the camera's height step by step where it jumps (mingle.js's SWING up tells where).
// at: [[km to come to, pace, km from which on it is watched, metres of the day it is watched]]. Told: the greatest change of its step up or down (m, from one 1/30 s to the next), and the steps about it: height, land under it, way's height, how far beside the way. Pictures: the two steps before and the two after (each drawn as it stands).
const o = { at: [], wait: 200, w: 720, h: 400, name: "kick", ...O }, out = [], pics = [], c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n));
const go = async (km, pace, from, long, shootAt) => {
  const t0 = performance.now(); P.walk(false, pace); P.eye.up = 1.7; void P.seek(km * 1000); let k0 = 0; while (performance.now() - t0 < o.wait * 1000) { await rest(5); if (++k0 > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) break; }
  P.walk(true, pace); const l = []; for (let k = 0; k < 9000; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); P.pose(1 / 30); if (k % 5 === 0) await rest(); const m = P.where(); if (m.day < from * 1000 && !shootAt) continue; const y = P.parts.cam.position.y, w = P.way(m.along);
    l.push({ k, day: m.day, y, land: P.height(m.x, m.z), way: w.y, off: Math.hypot(w.x - m.x, w.z - m.z) });
    if (shootAt && k >= shootAt - 2 && k <= shootAt + 1) { P.quiet(false); const s = JSON.stringify([P.eye.yaw, P.eye.pitch]); for (let r = 0; r < 3; r++) P.draw(0); const q = document.createElement("canvas"); q.width = o.w; q.height = o.h; q.getContext("2d").drawImage(c, 0, (c.height - (c.width * o.h) / o.w) / 2, c.width, (c.width * o.h) / o.w, 0, 0, o.w, o.h); pics.push([`${(m.day / 1000).toFixed(4)} km, step ${k}: ${y.toFixed(2)} m high, drawn at ${P.parts.cam.position.y.toFixed(2)}`, q]); P.quiet(true); if (k > shootAt) break; }
    if (!shootAt && m.day > from * 1000 + long) break;
  }
  return l;
};
for (const [km, pace = 6, from = km, long = 60] of o.at) {
  P.quiet(true); const l = await go(km, pace, from, long); if (!l.length) { out.push(`${km} km, ${pace}x: nothing watched, the day stood at ${(P.where().day / 1000).toFixed(3)} km`); continue; } let best = 0, i = 0; for (let j = 2; j < l.length; j++) { const d = Math.abs(l[j].y - 2 * l[j - 1].y + l[j - 2].y); if (d > best) (best = d), (i = j); }
  out.push(`${km} km, ${pace}x: at most ${best.toFixed(3)} m, at ${(l[i].day / 1000).toFixed(4)} km (step ${l[i].k}, ${l.length} steps watched)` + l.slice(Math.max(0, i - 4), i + 5).map((q) => `\n    ${(q.day / 1000).toFixed(4)} km: ${q.y.toFixed(3)} high, land ${q.land.toFixed(2)}, way ${q.way.toFixed(2)}, ${q.off.toFixed(2)} m beside it`).join(""));
  if (o.shots) await go(km, pace, from, long, l[i].k);
}
P.walk(false); P.quiet(false);
if (pics.length) { const N = 4, H = Math.ceil(pics.length / N), s = document.createElement("canvas"); s.width = N * o.w; s.height = H * (o.h + 22); const g = s.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, s.width, s.height); g.fillStyle = "#000"; g.font = "15px sans-serif"; pics.forEach(([t, q], i) => { const x = (i % N) * o.w, y = Math.floor(i / N) * (o.h + 22); g.drawImage(q, x, y + 22); g.fillText(t, x + 4, y + 16); }); pictures[o.name] = s.toDataURL("image/jpeg", 0.88).split(",")[1]; }
return out.join("\n");
