// A question for walk.mjs ask (put by run.mjs, which sets O): walks on at some places and says what changes at once.
// The camera is held still for a few frames at a time (P.watch) while the walker goes on, then set down again where the walker is: so the camera's own motion is never in what is compared.
// Every patch of 8 points is held against the frame before; what counts is a SPIKE: a change much larger than is usual there while the camera is held (the middle one of the other frames' changes; swaying and walking animals change evenly).
// (Held against the frames right before and after it, a flicker of one frame was missed, being two changes on end: the planted fault found that.)
// SLOW: what has changed most between the first and the last picture of one stand of the camera (a thing that fades in within a second or two; a walking animal shows here too, so look at the picture).
// plant: hides the biggest trees, shrubs or animals for one frame at that frame, to see that the look is not blind.
// Blind: the one frame in `hold` where the camera is set down anew. Things at the picture's edges are left out (the walker's own view ends there).
const o = { at: [10.3], pace: 1, secs: 5, up: 1.7, turn: 0, weather: "", calm: true, lead: 5, pics: 12, less: [], stills: 3, min: 6, least: 18, plant: 0, herds: true, sheet: 300, ...O };
const c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n)), W = 640, H = Math.round((W * c.height) / c.width), B = 8, X = W / B, Y = Math.floor(H / B), dt = 1 / 30;
const canvas = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; };
const t = canvas(W, H), g = t.getContext("2d", { willReadFrequently: true }), out = [], shots = [], stills = [], began = performance.now();
const v = 1.35 * o.pace, hold = o.hold ?? Math.max(3, Math.min(12, Math.round(1.2 / (v * dt)) + 1));
P.herds.on = o.herds;
for (const km of o.at) {
  const t0 = performance.now();
  await go(km);
  if (o.weather) P.set({ weather: o.weather });
  P.wood().leaves.mesh.visible = false;
  for (const [n, q] of [["trees", P.wood().group], ["low", P.low().group], ["grass", P.parts.grass.group], ["built", P.works.group]]) q.visible = !o.less.includes(n);
  P.parts.light.noWood = o.less.includes("far"); P.parts.light.sun.castShadow = !o.less.includes("sharp");
  P.eye.up = o.up; P.walk(true, o.pace);
  const turned = () => { if (o.turn) P.eye.yaw += o.turn; if (o.up > 5) P.eye.pitch = -0.4; };
  // (animals and people come as the page runs)
  for (let k = 0; k < o.lead * 30; k++) { P.quiet(k % 5 !== 0); P.step(dt); turned(); P.draw(dt); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); }
  P.calm(o.calm);
  const name = document.getElementById("place").textContent, N = Math.round(o.secs * 30), ring = Array.from({ length: hold }, () => canvas(c.width, c.height)), info = [], events = [];
  let yaw0 = 0, lo = 2, hi = X - 2, was, ds = [], sum = 0, frames = 0;
  const spikes = (d, others, k) => {
    const hot = new Map();
    for (let y = 1; y < Y - 1; y++) for (let x = lo; x < hi; x++) {
      const i = y * X + x; if (d[i] < o.min) continue;
      // (what is usual there: the most of it and its neighbours in each other frame, and of those the middle one)
      const u = others.map((e) => { let m = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) m = Math.max(m, e[i + q * X + p]); return m; }).sort((a, b) => a - b), m = u.length ? u[u.length >> 1] : 0;
      if (d[i] - m > o.min * 0.7) hot.set(i, d[i] - m);
    }
    while (hot.size) {
      const [i0] = hot.keys(), q = [i0], part = [[i0, hot.get(i0)]]; hot.delete(i0);
      while (q.length) { const i = q.pop(); for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const j = i + y * X + x; if (hot.has(j)) part.push([j, hot.get(j)]), hot.delete(j), q.push(j); } }
      const xs = part.map(([i]) => i % X), ys = part.map(([i]) => Math.floor(i / X)), score = part.reduce((s, [, e]) => s + e, 0);
      events.push({ k, score: Math.round(score), n: part.length, by: Math.round(Math.max(...part.map((e) => e[1]))), x: Math.min(...xs) * B, y: Math.min(...ys) * B, w: (Math.max(...xs) - Math.min(...xs) + 1) * B, h: (Math.max(...ys) - Math.min(...ys) + 1) * B });
    }
  };
  const pair = (m, a, b) => { const s = c.width / W, pad = 24, w = Math.min(W, Math.max(m.w + 2 * pad, 150)), h = Math.min(H, Math.max(m.h + 2 * pad, 90)), x = Math.max(0, Math.min(W - w, m.x + m.w / 2 - w / 2)), y = Math.max(0, Math.min(H - h, m.y + m.h / 2 - h / 2)), q = canvas(w * s * 2 + 6, h * s), e = q.getContext("2d"); [a, b].forEach((f, i) => e.drawImage(f, x * s, y * s, w * s, h * s, i * (w * s + 6), 0, w * s, h * s)); return q; };
  const lists = () => ({ trees: `${P.wood().was?.x} ${P.wood().was?.z}`, low: `${P.low().was?.x} ${P.low().was?.z}`, far: P.parts.light.woodAt?.map((q) => q.use).join(), herds: P.herds.all.map((h) => h.kind).join(), built: P.works.all.length, land: P.notes.length, origin: `${P.origin().x} ${P.origin().z}` });
  let L = lists(), snap = -1; const best = [], slow = []; let first, firstPic = canvas(c.width, c.height), peak = 0;
  for (let k = 0; k < N; k++) {
    const anew = k % hold === 0;
    if (anew) P.watch(false);
    P.step(dt); turned(); const hid = o.plant && k === o.plant ? [P.wood().group, P.low().group, ...P.herds.bands.map((b) => b.mesh)].filter((m) => m.visible) : [];
    for (const m of hid) m.visible = false;
    P.draw(dt); for (const m of hid) m.visible = true;
    if (anew) P.watch(true), P.draw(0), P.draw(0), (yaw0 = P.eye.yaw), (lo = 2), (hi = X - 2);
    // (only what the walker's own view has too: as the head turns, what leaves it is rightly no longer drawn, and mountains seemed to lose pieces)
    { const h = Math.atan(Math.tan((P.parts.cam.fov * Math.PI) / 360) * c.width / c.height), a = Math.atan2(Math.sin(P.eye.yaw - yaw0), Math.cos(P.eye.yaw - yaw0)), col = (v) => ((Math.tan(v) / Math.tan(h) + 1) / 2) * X; if (a > 0) lo = Math.max(lo, Math.ceil(col(a - h)) + 2); else if (a < 0) hi = Math.min(hi, Math.floor(col(a + h)) - 2); }
    g.drawImage(c, 0, 0, W, H);
    const now = g.getImageData(0, 0, W, H).data, l = lists(), d = anew || !was ? undefined : new Float32Array(X * Y);
    if (anew) (first = now), firstPic.getContext("2d").drawImage(c, 0, 0);
    if (k % hold === hold - 1) {
      const e = new Float32Array(X * Y); for (let y = 0; y < Y * B; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 4; e[Math.floor(y / B) * X + (x >> 3)] += (Math.abs(now[j] - first[j]) + Math.abs(now[j + 1] - first[j + 1]) + Math.abs(now[j + 2] - first[j + 2])) / (3 * B * B); }
      const n0 = events.length; spikes(e, [], k); const mine = events.splice(n0).sort((a, b) => b.score - a.score)[0];
      if (mine && (slow.length < 3 || mine.score > slow[slow.length - 1].score)) slow.push({ ...mine, km, day: P.where().day, slow: true, pic: pair(mine, firstPic, c) }), slow.sort((a, b) => b.score - a.score), (slow.length = Math.min(3, slow.length));
    }
    if (d) { for (let y = 0; y < Y * B; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 4; d[Math.floor(y / B) * X + (x >> 3)] += Math.abs(now[j] - was[j]) + Math.abs(now[j + 1] - was[j + 1]) + Math.abs(now[j + 2] - was[j + 2]); } for (let i = 0; i < d.length; i++) (d[i] /= 3 * B * B), (sum += d[i]), (peak = Math.max(peak, d[i])); frames++; }
    info[k] = Object.keys(l).filter((q) => l[q] !== L[q]).map((q) => (q === "herds" ? `herds ${L.herds} > ${l.herds}` : q)); L = l;
    ring[k % hold].getContext("2d").drawImage(c, 0, 0);
    if (d) ds.push([k, d]);
    // (judged when the camera is about to be set down anew: all the pictures of this stand are still there)
    if (k % hold === hold - 1) {
      const n0 = events.length;
      for (const [f, e] of ds) spikes(e, ds.filter((q) => q[0] !== f).map((q) => q[1]), f);
      for (const mine of events.slice(n0).sort((a, b) => b.score - a.score).slice(0, 2)) if (mine.score > o.least && (best.length < 4 || mine.score > best[best.length - 1].score)) best.push({ ...mine, km, day: P.where().day, pic: pair(mine, ring[(mine.k - 1) % hold], ring[mine.k % hold]) }), best.sort((a, b) => b.score - a.score), (best.length = Math.min(best.length, 4));
      ds = [];
    }
    was = now;
    if (o.stills && Math.floor((k * o.stills) / N) !== snap) { snap = Math.floor((k * o.stills) / N); const q = canvas(480, Math.round((480 * c.height) / c.width)); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); stills.push([`${name.slice(0, 34)} ${(P.where().day / 1000).toFixed(2)}`, q]); }
    if (k % 2 === 0) await rest();
  }
  P.watch(false); P.calm(false); P.walk(false); shots.push(...best.map((b) => ({ ...b, why: info[b.k].join(" ") })), ...slow.map((b) => ({ ...b, why: "slow" })));
  events.sort((a, b) => b.score - a.score);
  out.push(`${km} km ${name}: ${events.filter((e) => e.score > o.least).length} spikes in ${frames} frames of ${N}, mean change ${(sum / frames / X / Y).toFixed(2)}, largest change of one patch ${peak.toFixed(1)}, walked to ${(P.where().day / 1000).toFixed(3)}, slow ${slow.map((e) => `${e.score} (${e.w}x${e.h} at ${e.x},${e.y})`).join(" ")}, up ${P.where().up.toFixed(1)}, ${P.herds.all.map((h) => h.kind).join(",")}, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  for (const e of events.slice(0, 6)) if (e.score > o.least) out.push(`    frame ${e.k}: score ${e.score}, ${e.n} patches by ${e.by}, ${e.w}x${e.h} at ${e.x},${e.y}; ${info[e.k].join(" ") || "nothing told"}`);
}
const label = (e, s, x, y) => { e.font = "15px sans-serif"; e.fillStyle = "rgba(0,0,0,.65)"; e.fillRect(x, y, e.measureText(s).width + 8, 20); e.fillStyle = "#fff"; e.fillText(s, x + 4, y + 15); };
const sheet = (list, cols, w, name) => { if (!list.length) return; const h = Math.max(...list.map(([, q]) => Math.min(o.sheet, (q.height * w) / q.width))), s = canvas(cols * w, Math.ceil(list.length / cols) * (h + 4)), e = s.getContext("2d"); list.forEach(([l, q], i) => { const k = Math.min(w / q.width, h / q.height), x = (i % cols) * w, y = Math.floor(i / cols) * (h + 4); e.drawImage(q, x, y, q.width * k, q.height * k); label(e, l, x, y); }); /* (a second sweep of the same job, at another pace, wrote over the first one's) */ window.pictures[window.pictures[name] ? `${name}-${o.pace}x` : name] = s.toDataURL("image/jpeg", 0.72).split(",")[1]; };
for (const [n, l] of [["spikes", shots.filter((s) => !s.slow)], ["slow", shots.filter((s) => s.slow)]]) sheet(l.sort((a, b) => b.score - a.score).slice(0, o.pics).map((s) => [`${(s.day / 1000).toFixed(2)} f${s.k} s${s.score} ${s.why.slice(0, 40)}`, s.pic]), 3, 640, n);
sheet(stills, o.stills > 3 ? o.stills : 3, 480, "stills");
return out.join("\n") + `\nin all ${((performance.now() - began) / 1000).toFixed(0)} s; camera held ${hold} frames at a time`;
