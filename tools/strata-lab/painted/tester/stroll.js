// A question for walk.mjs ask (put by run.mjs, which sets O): every country as a visitor has it (brushes, party, animals, wind, its own camera), come to as by the bar and walked at one pace after another, in real time by steps that a tab out of view does not slow down.
// at: [[km, ...], ...]; walks: [[pace, seconds], ...]; up and pitch for all; `hz` pictures a second are kept small. After each place every patch of a picture is looked for in the next (the walk itself taken out), and what cannot be found again, much more than round about in time, came, went or changed at once:
// NAME-events (the worst `most` moments of the job: two before, three from it on). NAME-0, -1, ...: a whole picture at the end of each pace, `w` wide. Said: how far one got at each pace, frames a second, when the worst moments were.
const o = { at: [], walks: [[1, 4], [6, 5], [30, 4]], hz: 10, wide: 640, w: 900, most: 14, per: 9, wait: 110, all: 1000, name: "stroll", ...O }, c = document.getElementById("view"), out = [], shots = [], ev = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
// (and the page's own clocks go by messages too while this runs: a jump waits by them several times, and in a tab long out of view a browser rings them once a minute: jumps took over 110 s, and never came to their end)
const bell = window.setTimeout, hush = window.clearTimeout, off = new Set(); let rung = 0; window.setTimeout = (f, n = 0, ...a) => { if (n > 1000 || typeof f !== "function") return bell.call(window, f, n, ...a); const id = -++rung; void rest(n).then(() => off.delete(id) || f(...a)); return id; }; window.clearTimeout = (id) => (id < 0 ? void off.add(id) : hush.call(window, id));
const cv = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; }, W = o.wide, H = Math.round((W * c.height) / c.width) & ~15, B = 16, X = W / B, Y = H / B;
const small = cv(W, H), sg = small.getContext("2d", { willReadFrequently: true });
const began = performance.now();
for (const [km] of o.at) {
  if (performance.now() - began > o.all * 1000) { out.push(`${km} km: no time left, not looked at`); continue; }
  const t0 = performance.now(); P.walk(false); if (o.up) P.eye.up = 1.7; void P.seek(km * 1000); let k = 0, there = false; for (; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { out.push(`${km} km: NOT there after ${o.wait} s, not walked`); continue; }
  if (o.up) { P.eye.up = o.up; P.pose?.(9); } const F = [], came = performance.now() - t0, said = [];
  for (const [pace, secs] of o.walks) {
    P.walk(true, pace); const a = P.where().day, t1 = performance.now(); let last = -1e9, n = 0, worst = 0;
    for (let k = 0; k < 30 * secs; k++) {
      const t = performance.now(); P.step(1 / 30); if (o.pitch !== undefined) P.eye.pitch = o.pitch; P.draw(1 / 30); n++;
      if (k / 30 - last >= 1 / o.hz - 0.01) { last = k / 30; sg.imageSmoothingQuality = "high"; sg.drawImage(c, 0, 0, W, H); const d = sg.getImageData(0, 0, W, H).data; F.push({ d, km: P.where().day / 1000, pace, s: k / 30 }); }
      const spent = performance.now() - t; worst = Math.max(worst, spent); await rest(Math.max(0, 33 - spent));
    }
    const q = cv(o.w, Math.round((o.w * c.height) / c.width)); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); const w = P.where();
    shots.push([`${(w.day / 1000).toFixed(2)} km, ${pace}x, ${document.getElementById("place").textContent}`, q]); said.push(`${pace}x ${((w.day - a) / secs).toFixed(1)} m/s, ${((n * 1000) / (performance.now() - t1)).toFixed(0)} a second, worst ${worst.toFixed(0)} ms`);
  }
  P.walk(false); const t2 = performance.now(), R = [];
  for (let n = 1; n < F.length; n++) {
    const a = F[n - 1].d, b = F[n].d, res = new Float32Array(X * Y); if (F[n].pace === F[n - 1].pace) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
      const px = x * B, py = y * B, at = (dx, dy, cap) => { if (px + dx < 0 || py + dy < 0 || px + dx + B > W || py + dy + B > H) return 1e9; let s = 0; for (let j = 0; j < B; j += 2) { for (let i = 0; i < B; i += 2) { const p = ((py + j) * W + px + i) * 4, q = ((py + dy + j) * W + px + dx + i) * 4; s += Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]); } if (s > cap) return s; } return s; };
      let best = at(0, 0, 1e9); if (best > 192 * 6) for (let r = 1; r <= 6 && best > 192 * 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : 2 * r) best = Math.min(best, at(dx, dy, best)); res[y * X + x] = best / 192;
    }
    R.push(res); if (n % 10 === 0) await rest();
  }
  let many = 0; const mine = [];
  for (let n = 0; n < R.length; n++) { const near = [-4, -3, -2, -1, 1, 2, 3, 4].map((d) => (F[n + 1 + d]?.pace === F[n + 1].pace ? R[n + d] : undefined)).filter(Boolean); if (near.length < 3) continue; const hot = [];
    for (let k = 0; k < X * Y; k++) { if (R[n][k] < 7) continue; const u = near.map((q) => q[k]).sort((x, y) => x - y)[near.length >> 1]; if (R[n][k] > u * 1.8 + 3) hot.push([k % X, Math.floor(k / X), R[n][k] - u]); } if (hot.length) many++, mine.push({ n: n + 1, hot, score: hot.reduce((s, h) => s + h[2], 0) }); }
  mine.sort((a, b) => b.score - a.score); const top = []; for (const e of mine) if (top.every((t) => Math.abs(t.n - e.n) > 4)) { top.push(e); if (top.length >= 3) break; }
  for (const e of top) { const pics = []; for (let i = -2; i <= 2; i++) { const f = F[e.n + i]; if (!f) { pics.push(null); continue; } const q = cv(W, H); q.getContext("2d").putImageData(new ImageData(f.d, W, H), 0, 0); pics.push(q); } const f = F[e.n]; ev.push({ ...e, pics, name: `${f.km.toFixed(3)} km, ${f.pace}x, ${f.s.toFixed(1)} s, ${Math.round(e.score)}` }); }
  out.push(`${km} km: there after ${(came / 1000).toFixed(1)} s; ${said.join("; ")}; ${many} of ${R.length} with something at once, worst ${top.map((e) => `${F[e.n].km.toFixed(3)} ${F[e.n].pace}x ${Math.round(e.score)}`).join(", ")}; judged in ${((performance.now() - t2) / 1000).toFixed(0)} s`);
}
ev.sort((a, b) => b.score - a.score); ev.length = Math.min(ev.length, o.most);
if (ev.length) { const w = 440, h = Math.round((w * H) / W), s = cv(5 * w, ev.length * (h + 3)), g = s.getContext("2d"); g.font = "14px sans-serif"; ev.forEach((e, r) => { e.pics.forEach((q, i) => { if (q) g.drawImage(q, i * w, r * (h + 3), w, h); if (i === 2) { g.strokeStyle = "#f0f"; for (const [x, y] of e.hot) g.strokeRect((x * B * w) / W, r * (h + 3) + (y * B * w) / W, (B * w) / W, (B * w) / W); } }); g.fillStyle = "#fff"; g.fillRect(0, r * (h + 3), 210, 18); g.fillStyle = "#000"; g.fillText(e.name, 4, r * (h + 3) + 14); }); window.pictures[`${o.name}-events`] = s.toDataURL("image/jpeg", 0.8).split(",")[1]; }
const C = Math.min(3, o.walks.length); for (let n = 0; n * o.per < shots.length; n++) { const g0 = shots.slice(n * o.per, (n + 1) * o.per), h = g0[0][1].height, s = cv(C * o.w, h * Math.ceil(g0.length / C)), g = s.getContext("2d"); g0.forEach(([l, q], i) => { const x = (i % C) * o.w, y = Math.floor(i / C) * h; g.drawImage(q, x, y); g.font = "17px sans-serif"; g.fillStyle = "#fff"; g.fillRect(x, y, 330, 22); g.fillStyle = "#000"; g.fillText(l, x + 4, y + 16); }); window.pictures[`${o.name}-${n}`] = s.toDataURL("image/jpeg", 0.82).split(",")[1]; }
window.setTimeout = bell; window.clearTimeout = hush; await new Promise((f) => bell(f, 50)); ch.port1.close();
return out.join("\n");
