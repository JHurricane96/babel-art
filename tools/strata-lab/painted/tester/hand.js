// A question for walk.mjs ask (put by run.mjs, which sets O): somebody turns the view by hand (quickly, but as a hand does it) and holds still: is everything there with the first picture, the animals and their shadows too, or does something come in after it?
// Time stands still (only the view moves), so whatever differs came late. `turn.js` asks it without animals and leaves; `rests.js` for a turn all at once.
// at: km; by: degrees; frames: over so many pictures; wait: so many pictures later we look again. Pictures: hand-N, before and after, where the most differs.
const o = { at: [6.6], by: 100, frames: 18, wait: 20, most: 6, name: "hand", ...O }, out = [], rows = [], c = document.getElementById("view"), W = 960, H = Math.round((W * c.height) / c.width), B = 8, X = W / B, Y = Math.floor(H / B);
const rest = (n = 0) => new Promise((f) => setTimeout(f, n)), take = () => { const q = document.createElement("canvas"); q.width = W; q.height = H; const g = q.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H); return { q, d: g.getImageData(0, 0, W, H).data }; };
const differ = (a, b) => { const l = []; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += Math.abs(a.d[k] - b.d[k]) + Math.abs(a.d[k + 1] - b.d[k + 1]) + Math.abs(a.d[k + 2] - b.d[k + 2]); } l.push(s / 3 / B / B); } return l; };
for (const km of o.at) {
  P.walk(false); void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200; }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, 6); for (let k = 0; k < 60; k++) { P.step(1 / 30); if (k > 50) P.draw(1 / 30); await rest(); } P.walk(false); for (let k = 0; k < 8; k++) { P.draw(0); await rest(); }
  const yaw0 = P.eye.yaw;
  for (const way of [1, -1]) { const there1 = yaw0 + (way * o.by * Math.PI) / 180;
    for (const [name, from, to] of [[`${way > 0 ? "right" : "left"}`, yaw0, there1], ["back", there1, yaw0]]) {
      for (let k = 1; k <= o.frames; k++) { P.eye.yaw = from + (to - from) * (0.5 - 0.5 * Math.cos((Math.PI * k) / o.frames)); P.draw(0); await rest(); }
      const a = take(), herds = P.herds.all.filter((h) => h.rests).length; P.draw(0); const a1 = take(); for (let k = 0; k < o.wait; k++) { P.draw(0); await rest(); } const b = take(); P.draw(0); const b1 = take();
      const l = differ(a, b), n = (q) => q.filter((v) => v > 10).length, i = l.indexOf(Math.max(...l)); out.push(`${n(l) > 3 ? "SEE" : "ok "} ${km} km, ${name}: ${n(l)} fields of ${l.length} came late (${n(differ(a, a1))} of them with the very next picture), the most ${Math.max(...l).toFixed(0)} at ${(((i % X) + 0.5) / X).toFixed(2)}, ${((Math.floor(i / X) + 0.5) / Y).toFixed(2)}; at rest ${n(differ(b, b1))}; ${herds} of ${P.herds.all.length} herds rest`);
      if (n(l) > 3) rows.push([n(l), `${km} ${name}`, a.q, b.q, i]); } }
  P.eye.yaw = yaw0; }
rows.sort((a, b) => b[0] - a[0]).slice(0, o.most).forEach(([, l, a, b, i], k) => { const s = document.createElement("canvas"); s.width = 1208; s.height = H * 0.63 + 304; const e = s.getContext("2d"), cx = Math.max(0, Math.min(W - 300, ((i % X) + 0.5) * B - 150)), cy = Math.max(0, Math.min(H - 150, Math.floor(i / X) * B - 75)); [a, b].forEach((q, j) => { e.drawImage(q, j * 604, 0, 600, H * 0.625); e.drawImage(q, cx, cy, 300, 150, j * 604, H * 0.63, 600, 300); e.fillStyle = "#fff"; e.fillRect(j * 604, 0, 190, 19); e.fillStyle = "#000"; e.font = "15px sans-serif"; e.fillText(`${l}: ${j ? "later" : "first"}`, j * 604 + 4, 15); }); window.pictures[`${o.name}-${k}`] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; });
return out.join("\n");
