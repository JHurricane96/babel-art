// A question for walk.mjs ask (put by run.mjs, which sets O): picture after picture of one stretch, to see with one's own eyes whether something came at once.
// at: [[km, pace, skip, secs, aside], ...]: come to as by the bar, walked `skip` seconds at `pace` without keeping anything, then `secs` seconds of which `hz` pictures a second are kept (30: every step), `aside` radians beside where the view goes.
// box: [x, y, w, h] in parts of the picture (0 to 1): how bright it is there in each picture, and the largest step from one to the next, is said for each stretch. `day`: begin to keep when the way counts this many km instead of after `skip`.
const o = { at: [], hz: 30, w: 440, cols: 5, name: "frames", box: [0, 0.5, 1, 0.5], ...O }, c = document.getElementById("view"), out = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
let nth = 0;
for (const [km, pace = 1, skip = 0, secs = 1, aside = 0, day] of o.at) {
  P.walk(false); P.eye.up = 1.7; void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200; }
  P.walk(true, pace); const got = [], lum = []; let yaw, kept = 0;
  const step = () => { if (yaw !== undefined) P.eye.yaw -= yaw; P.step(1 / 30); yaw = aside; P.eye.yaw += aside; P.draw(1 / 30); };
  for (let k = 0; day ? P.where().day < day * 1000 && k < 9000 : k < 30 * skip; k++) { const t = performance.now(); step(); await rest(Math.max(0, 33 - performance.now() + t)); }
  for (let k = 0; k < 30 * secs; k++) {
    const t = performance.now(); step(); if ((k * o.hz) % 30 < o.hz) {
      const q = document.createElement("canvas"); q.width = o.w; q.height = Math.round((o.w * c.height) / c.width); const g = q.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, q.width, q.height);
      const [bx, by, bw, bh] = o.box, d = g.getImageData(bx * q.width, by * q.height, bw * q.width, bh * q.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; lum.push(s / d.length / 0.75);
      got.push([`${(P.where().day / 1000).toFixed(4)} km, ${pace}x, ${(k / 30).toFixed(2)} s`, q]); kept++; }
    await rest(Math.max(0, 33 - performance.now() + t)); }
  P.walk(false); let at = 1; for (let i = 2; i < lum.length; i++) if (Math.abs(lum[i] - lum[i - 1]) > Math.abs(lum[at] - lum[at - 1])) at = i;
  out.push(`${km} km, ${pace}x${there ? "" : " (NOT there)"}: ${kept} pictures, brightness of the box ${lum.map((v) => v.toFixed(0)).join(" ")}; largest step ${(lum[at] - lum[at - 1]).toFixed(1)} at ${got[at][0]}`);
  // (at most four rows a stretch: those round the largest step)
  const n = o.cols * 4, a = Math.max(0, Math.min(got.length - n, at - (n >> 1))), show = got.slice(a, a + n), h = show[0][1].height, s = document.createElement("canvas"); s.width = o.cols * o.w; s.height = h * Math.ceil(show.length / o.cols); const g = s.getContext("2d"); g.font = "13px sans-serif";
  show.forEach(([l, q], i) => { const x = (i % o.cols) * o.w, y = Math.floor(i / o.cols) * h; g.drawImage(q, x, y); g.fillStyle = "#fff"; g.fillRect(x, y, 190, 16); g.fillStyle = "#000"; g.fillText(l, x + 3, y + 12); }); window.pictures[`${o.name}${nth++}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; }
ch.port1.close(); return out.join("\n");
