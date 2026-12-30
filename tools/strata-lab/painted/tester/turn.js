// A question for walk.mjs ask (put by run.mjs, which sets O): the view turned quickly, as by the mouse. Is what comes into it there with the first frame, or does it come later?
// Turns by so much in so many frames, takes the picture of the last of them, waits (the wind, the beasts and the walker stand still) and takes it again: what differs came late.
const o = { at: [27.5], by: 1.6, frames: 6, wait: 45, lead: 3, ...O };
const c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), W = 640, H = Math.round((W * c.height) / c.width), B = 8, X = W / B, Y = Math.floor(H / B), t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), out = [], rows = []; t.width = W; t.height = H;
const grab = () => { g.drawImage(c, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; }, keep = () => { const q = document.createElement("canvas"); q.width = 600; q.height = Math.round((600 * c.height) / c.width); q.getContext("2d").drawImage(c, 0, 0, q.width, q.height); return q; };
for (const km of o.at) for (const way of [1, -1]) {
  await go(km); P.wood().leaves.mesh.visible = false; for (let k = 0; k < o.lead * 30; k++) { P.quiet(k < o.lead * 30 - 10); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); }
  P.calm(true); P.herds.on = false; const from = P.eye.yaw, frame = (yaw) => { P.step(0); P.eye.yaw = yaw; P.draw(1 / 30); };
  for (let k = 0; k < 6; k++) frame(from), await rest();
  for (let k = 1; k <= o.frames; k++) frame(from + (way * o.by * k) / o.frames), await rest();
  const a = grab(), pa = keep(); for (let k = 0; k < o.wait; k++) frame(from + way * o.by), await rest();
  const b = grab(), pb = keep(); frame(from + way * o.by); const b2 = grab(), late = [], own = []; for (const [p, q, l] of [[a, b, late], [b, b2, own]]) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]); } l.push(s / 3 / B / B); }
  const n = (l) => l.filter((v) => v > 10).length;
  out.push(`${km} km, turned ${way > 0 ? "right" : "left"} by ${((o.by * 180) / Math.PI).toFixed(0)} degrees in ${o.frames} frames: ${((100 * n(late)) / late.length).toFixed(1)}% of the picture came or changed later (by over 10 of 255; the most ${Math.max(...late).toFixed(0)}); from one frame to the next at rest ${((100 * n(own)) / own.length).toFixed(1)}%`); rows.push([`${km} ${way > 0 ? "right" : "left"}`, pa, pb]); P.calm(false); P.herds.on = true;
}
const s = document.createElement("canvas"); s.width = 1206; s.height = rows.length * (rows[0][1].height + 4); const e = s.getContext("2d"); rows.forEach(([l, a, b], i) => { const y = i * (a.height + 4); e.drawImage(a, 0, y); e.drawImage(b, 606, y); e.font = "15px sans-serif"; e.fillStyle = "#fff"; e.fillRect(0, y, 190, 19); e.fillStyle = "#000"; e.fillText(`${l}: first, later`, 4, y + 15); }); window.pictures.turn = s.toDataURL("image/jpeg", 0.75).split(",")[1];
return out.join("\n");
