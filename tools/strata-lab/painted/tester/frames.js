// A question for walk.mjs ask (put by run.mjs, which sets O): frame after frame at a place that leaps.js told of. at: [[km, pace, from (km: set down there and walk on unseen till km)], ...]; n frames, every `each`th kept, `w` wide, three beside each other.
// Said with each: how much of the picture (blocks of 1/60 of its width) changed from the kept one before, the mean and the largest, of 255.
const o = { at: [], n: 9, each: 1, w: 752, name: "frames", ...O }, c = document.getElementById("view"), out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.();
const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
for (const [j, [km, pace = 30, from = km - 0.1]] of o.at.entries()) {
  void P.seek(from * 1000); for (let k = 0; k < 6000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - from * 1000) < 200) break; }
  P.walk(true, pace); for (let k = 0; k < 9000 && P.where().day < km * 1000; k++) { P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); }
  const h = Math.round((o.w * c.height) / c.width), s = document.createElement("canvas"); s.width = 3 * o.w; s.height = h * Math.ceil(o.n / 3); const g = s.getContext("2d", { willReadFrequently: true }); let was;
  const t = document.createElement("canvas"); t.width = 60; t.height = Math.round((60 * c.height) / c.width); const tg = t.getContext("2d", { willReadFrequently: true });
  for (let k = 0; k < o.n * o.each; k++) { P.step(1 / 30); P.draw(1 / 30); if (k % o.each === 0) { const i = k / o.each, x = (i % 3) * o.w, y = Math.floor(i / 3) * h, day = (P.where().day / 1000).toFixed(4); g.drawImage(c, x, y, o.w, h); g.font = "15px sans-serif"; g.fillStyle = "#fff"; g.fillRect(x, y, 110, 19); g.fillStyle = "#000"; g.fillText(`${day} km`, x + 4, y + 15);
      tg.imageSmoothingQuality = "high"; tg.drawImage(c, 0, 0, t.width, t.height); const d = tg.getImageData(0, 0, t.width, t.height).data; if (was) { let sum = 0, most = 0; for (let q = 0; q < d.length; q += 4) { const v = (Math.abs(d[q] - was[q]) + Math.abs(d[q + 1] - was[q + 1]) + Math.abs(d[q + 2] - was[q + 2])) / 3; sum += v; if (v > most) most = v; } out.push(`${day} km: ${(sum / (d.length / 4)).toFixed(2)} on the mean, ${most.toFixed(0)} at most`); } was = d; } await rest(); }
  P.walk(false); window.pictures[`${o.name}${j}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; out.push("");
}
ch.port1.close(); return out.join("\n");
