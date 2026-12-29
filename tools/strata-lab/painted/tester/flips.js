// A question for walk.mjs ask (put by run.mjs, which sets O): does light or shadow come or go at once anywhere in the picture, while one walks? at: [[km, pace, seconds, weather, aside, how high the eye (1.7 m), a picture every so many seconds (`see`)], ...].
// Every `each` steps the picture is laid out in 24 x 14 fields; a field jumps if it is brighter or darker than one step before by more than `by` (of 255), and hardly changed (less than a quarter of that) in the step before and the step after: what passes by changes on and on, what is switched changes once.
// Said: the most fields that jumped at once, where; and how bright the lower half was, least and most. Pictures: before and after for the `most` worst with at least `some` fields, and one picture every `see` seconds.
const o = { at: [], each: 2, by: 14, some: 6, most: 8, see: 12, w: 560, wait: 18, name: "flips", ...O }, c = document.getElementById("view"), out = [], worst = [], seen = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const X = 24, Y = 14, H = Math.round((o.w * c.height) / c.width), copy = () => { const q = document.createElement("canvas"); q.width = o.w; q.height = H; q.getContext("2d", { willReadFrequently: true }).drawImage(c, 0, 0, o.w, H); return q; };
const fields = (q) => { const d = q.getContext("2d").getImageData(0, 0, o.w, H).data, s = new Float32Array(X * Y), n = new Float32Array(X * Y); for (let y = 0; y < H; y += 2) for (let x = 0; x < o.w; x += 2) { const i = (y * o.w + x) * 4, k = Math.floor((y * Y) / H) * X + Math.floor((x * X) / o.w); s[k] += (d[i] + d[i + 1] + d[i + 2]) / 3; n[k]++; } return s.map((v, k) => v / n[k]); };
let last = "day";
for (const [km, pace = 1, secs = 30, weather = "day", aside = 0, up = 1.7, see = o.see] of o.at) {
  if (weather !== last) P.set({ weather: (last = weather) }); P.walk(false); P.eye.up = up; void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200; }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); const F = []; let yaw, next = 0, top = { n: 0 }, lo = 1e9, hi = 0;
  for (let k = 0; k < secs * 30; k++) {
    const t = performance.now(); if (yaw !== undefined) P.eye.yaw -= yaw; P.step(1 / 30); yaw = aside; P.eye.yaw += aside; if (o.skim && k % o.each) continue; P.draw((o.skim ? o.each : 1) / 30);
    if (k % o.each === 0) {
      const q = copy(), f = fields(q), l = `${(P.where().day / 1000).toFixed(4)} km, ${pace}x, ${(k / 30).toFixed(1)} s${weather !== "day" ? `, ${weather}` : ""}`; F.push({ q, f, l }); if (F.length > 4) F.shift();
      let s = 0; for (let i = X * 7; i < X * Y; i++) s += f[i] / (X * 7); lo = Math.min(lo, s); hi = Math.max(hi, s);
      if (F.length === 4) { const [a, b, d, e] = F.map((x) => x.f); let n = 0; for (let i = 0; i < X * Y; i++) if (Math.abs(d[i] - b[i]) > o.by && Math.abs(b[i] - a[i]) < o.by / 4 && Math.abs(e[i] - d[i]) < o.by / 4) n++; if (n > top.n) top = { n, l: F[2].l }; if (n >= o.some) worst.push({ n, was: F[1], is: F[2] }), worst.sort((p, r) => r.n - p.n), worst.splice(o.most); }
      if (k / 30 >= next) (next += see), seen.push([l, q]); }
    await rest(Math.max(0, o.wait * (o.skim ? o.each : 1) - performance.now() + t)); }
  P.walk(false); out.push(`${km} km, ${pace}x, ${secs} s${weather !== "day" ? `, ${weather}` : ""}${aside ? `, aside ${aside}` : ""}${up > 2 ? `, ${up} m up` : ""}, to ${(P.where().day / 1000).toFixed(3)}: at most ${top.n} of ${X * Y} fields at once${top.n ? ` (${top.l})` : ""}; the lower half ${lo.toFixed(0)} to ${hi.toFixed(0)} bright; ${document.getElementById("place").textContent}`); }
if (last !== "day") P.set({ weather: "day" });
const sheet = (l, cols, name) => { if (!l.length) return; const s = document.createElement("canvas"); s.width = cols * o.w; s.height = H * Math.ceil(l.length / cols); const g = s.getContext("2d"); g.font = "14px sans-serif"; l.forEach(([t, q], i) => { const x = (i % cols) * o.w, y = Math.floor(i / cols) * H; g.drawImage(q, x, y); g.fillStyle = "#fff"; g.fillRect(x, y, 290, 18); g.fillStyle = "#000"; g.fillText(t, x + 3, y + 14); }); window.pictures[name] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; };
sheet(worst.flatMap((x) => [[`${x.n} fields; before`, x.was.q], [x.is.l, x.is.q]]), 4, `${o.name}-jumps`); const per = 24; for (let n = 0; n * per < seen.length; n++) sheet(seen.slice(n * per, (n + 1) * per), 4, `${o.name}-${n}`);
ch.port1.close(); return out.join("\n");
