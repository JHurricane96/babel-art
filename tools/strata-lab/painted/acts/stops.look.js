// A question for walk.mjs ask: do the three stop for what the animals play beside the way, and is it in the picture while they stand? (shots.ts, `Watch`.) From some way before every scene of the day for which one stops (the day's own, `P.herds.stage.planned`), walked as it is walked with everything on.
// `const O = { most: 6, paces: [1, 6] }` before it (`at: [1, 5]`: only these of the day's), or nothing. Told of each: when they came to a stand and went on again, by the scene's own best moment; how fast we still were at that moment; how far to the side it stood (1: at the picture's edge). Pictures: at the best moment, three seconds after, and once on the way again.
const o = { most: 6, paces: [1, 6], w: 720, h: 405, wide: 3, before: 170, ...(typeof O === "undefined" ? {} : O) }, out = [], pics = [], c = document.getElementById("view"), st = P.herds.stage, cam = P.parts.cam, g = P.parts.grids, v3 = cam.position.clone(), rest = (n = 0) => new Promise((r) => setTimeout(r, n));
const side = (x, z) => { const p = v3.clone().set(x - P.origin().x, g.height(x, z) + 1.2, P.origin().z - z).project(cam); return p.z > 1 ? 9 : +p.x.toFixed(2); }, shoot = (text) => { for (let k = 0; k < 3; k++) P.draw(0); const q = document.createElement("canvas"); q.width = o.w; q.height = o.h; q.getContext("2d").drawImage(c, 0, 0, o.w, o.h); pics.push([text, q]); };
const all = [...(st.planned ?? [])].filter((p) => p.stop).sort((a, b) => a.s - b.s), some = o.at ? o.at.map((i) => all[i]) : o.most < all.length ? Array.from({ length: o.most }, (_, i) => all[Math.floor(((i + 0.5) * all.length) / o.most)]) : all;
out.push(`${all.length} scenes for which one stops: ${all.map((p) => `${p.scene} ${(p.s / 1000).toFixed(1)}`).join(", ")}`);
for (const [i, p] of some.entries()) {
  const pace = o.paces[i % o.paces.length], from = p.s - o.before * (pace > 2 ? 1.6 : 1);
  let km = from; P.walk(false, pace);
  for (let n = 0; n < 3; n++) { void P.seek(km); for (let k = 0, t0 = performance.now(); performance.now() - t0 < 90000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km) < 250) break; } const by = from - P.mark(); if (Math.abs(by) < 40) break; km += by; }
  for (let k = 0; k < 400 && (P.busy() || k < 40); k++) P.step(1e-3), await rest(8);
  P.walk(true, pace); const T = []; let was = false, s, stood, went, v = [], off = [], after;
  for (let k = 0; k < 30 * (o.secs ?? (pace > 2 ? 80 : 190)); k++) {
    P.step(1 / 30), P.set({ time: P.time() + 1 / 30 }); if (k % 6 === 0) await rest();
    s ??= st.on.find((q) => q.p === p || q.id === p.id || (q.scene.name === p.scene && Math.abs(q.p.s - p.s) < 200)); const t = P.time(), three = P.three();
    if (s?.begun !== undefined && !T.length && t >= s.begun + s.scene.best) T.push("best"), v.push(P.walker().going), shoot(`${p.scene} ${(P.mark() / 1000).toFixed(2)} km, ${pace}x: its best moment`);
    if (three.resting !== was) (was = three.resting) ? (stood = t) : (went = t);
    if (T.length === 1 && t >= s.begun + s.scene.best + 3) T.push("after"), shoot("3 s after");
    if (three.resting && s && k % 10 === 0) { const h = s.play.about?.() ?? s.play.home; off.push(side(h.x, h.z)); }
    if (went !== undefined && after === undefined && t > went + 5) (after = 1), shoot("on again, 5 s"); if (after) break;
  }
  P.walk(false); const b = s?.begun === undefined ? undefined : s.begun + s.scene.best, at = (t) => (t === undefined || b === undefined ? "never" : `${(t - b).toFixed(1)} s`);
  out.push(`${b !== undefined && stood !== undefined && off.length && off.every((q) => Math.abs(q) < 0.95) ? "ok " : "BAD"} ${p.scene} (${p.cast.map(([k, n]) => `${n} ${k}`).join(", ")}), road ${(p.s / 1000).toFixed(2)} km, ${pace}x: ${b === undefined ? "NOT begun" : `stood at ${at(stood)}, went on at ${at(went)} (0: its best moment), then still ${v[0]?.toFixed(1)} m/s; to the side ${off.length ? `${Math.min(...off)} to ${Math.max(...off)}` : "-"}`}`);
}
if (pics.length) { const N = Math.min(o.wide, pics.length), H = Math.ceil(pics.length / N), s = document.createElement("canvas"); s.width = N * o.w; s.height = H * (o.h + 22); const k = s.getContext("2d"); k.fillStyle = "#fff"; k.fillRect(0, 0, s.width, s.height); k.fillStyle = "#000"; k.font = "15px sans-serif"; pics.forEach(([t, q], i) => { const x = (i % N) * o.w, y = Math.floor(i / N) * (o.h + 22); k.fillText(t, x + 4, y + 16), k.drawImage(q, x, y + 22); }); pictures.stops = s.toDataURL("image/jpeg", 0.88).split(",")[1]; }
return out.join("\n");
