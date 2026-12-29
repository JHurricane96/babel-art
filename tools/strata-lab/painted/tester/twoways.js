// A question for walk.mjs ask (put by run.mjs, which sets O): the same moment drawn in two ways, one after the other, and where the two pictures differ. For a cheaper way of drawing that should show the same (`P.tune`).
// a, b: what `tune` is told for each way. at: [[km, pace, [seconds, ...], weather], ...]: come to as by the bar, walked, and at each of the seconds held still and drawn a, b, and a again (what a and a differ by is the drawing's own unrest).
// `plant` (a scene's name): after each moment the page goes on for a third of a second while that scene is not drawn anew, and the picture with what is left of it is held against the right one: a fault on purpose, to see that the check would find one.
// Said: how many of 10,000 points differ by more than `by` (of 255) between a and b, and between a and a; and who is within `near` metres. Pictures: a, b, and the difference five times as strong; the `most` worst, or all.
const o = { at: [], a: { poses: true }, b: { poses: false }, by: 24, near: 25, w: 452, most: 12, all: false, plant: "", name: "two", ...O }, c = document.getElementById("view"), out = [], got = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const grab = () => { const q = document.createElement("canvas"); q.width = o.w; q.height = Math.round((o.w * c.height) / c.width); const g = q.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, q.width, q.height); return { q, d: g.getImageData(0, 0, q.width, q.height).data }; };
const way = (t) => { P.tune(t); for (let k = 0; k < 3; k++) P.draw(0); return grab(); };
const off = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) n += Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > o.by; return (n * 40000) / x.length; };
let last = "day";
for (const [km, pace = 1, secs = [2], weather = "day"] of o.at) {
  P.tune(o.a); if (weather !== last) P.set({ weather: last = weather }); P.walk(false); void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200; }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); let k = 0;
  for (const s of secs) {
    for (; k < s * 30; k++) { const t = performance.now(); P.step(1 / 30); P.draw(1 / 30); await rest(Math.max(0, 33 - performance.now() + t)); }
    const A = way(o.a), B = way(o.b), A2 = way(o.a), ab = off(A.d, B.d), aa = off(A.d, A2.d), l = `${(P.where().day / 1000).toFixed(3)} km, ${pace}x, ${s} s${weather !== "day" ? `, ${weather}` : ""}: ${ab.toFixed(1)} (itself ${aa.toFixed(1)})`;
    let told = ""; if (o.plant) { const R = P.renderer, d = R.render; R.render = function (s, m) { if (s.name === o.plant) return; return d.call(R, s, m); }; const t0 = P.time(); for (let n = 0; n < 10; n++, k++) P.step(1 / 30); if (P.time() < t0 + 0.3) P.set({ time: t0 + 1 / 3 }); const bad = way(o.a); R.render = d; const right = way(o.a), as = way(o.b), again = way(o.a); told = `; the planted fault ${off(bad.d, right.d).toFixed(1)}, a against b then ${off(right.d, as.d).toFixed(1)} (itself ${off(right.d, again.d).toFixed(1)}, b against the second a ${off(as.d, again.d).toFixed(1)})`; }
    out.push(`${l}${told}, ${document.getElementById("place").textContent}`); got.push({ l, A, B, ab: ab - aa }); await rest(); } }
P.walk(false); if (last !== "day") P.set({ weather: "day" });
const show = o.all ? got : got.slice().sort((x, y) => y.ab - x.ab).slice(0, o.most), per = 8;
for (let n = 0; n * per < show.length; n++) { const some = show.slice(n * per, (n + 1) * per), h = some[0].A.q.height, s = document.createElement("canvas"); s.width = 6 * o.w; s.height = h * Math.ceil(some.length / 2); const g = s.getContext("2d"); g.font = "14px sans-serif";
  some.forEach(({ l, A, B }, i) => { const x = (i % 2) * 3 * o.w, y = (i >> 1) * h, D = new ImageData(o.w, h); for (let k = 0; k < D.data.length; k++) D.data[k] = k % 4 === 3 ? 255 : Math.min(255, 5 * Math.abs(A.d[k] - B.d[k])); g.drawImage(A.q, x, y); g.drawImage(B.q, x + o.w, y); g.putImageData(D, x + 2 * o.w, y); g.fillStyle = "#fff"; g.fillRect(x, y, 380, 18); g.fillStyle = "#000"; g.fillText(l, x + 3, y + 14); }); window.pictures[`${o.name}${n}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; }
ch.port1.close(); return out.join("\n");
