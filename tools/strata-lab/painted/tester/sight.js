// A question for walk.mjs ask (put by run.mjs, which sets O): does one see a great thing (a mark) from the way? at: [km, ...]: set down there, every `mark` nearer than `near` m: how far it is, how far to the right of where the camera looks (degrees; more than some 45 is out of a wide picture), how tall. A picture as one has it, and one with the eye turned to the nearest.
const o = { at: [], near: 350, w: 700, kind: "mark", name: "sight", ...O }, out = [], shots = [], c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n)), H = Math.round((o.w * c.height) / c.width);
const shot = (l) => { P.draw(1 / 30); const q = document.createElement("canvas"); q.width = o.w; q.height = H; q.getContext("2d").drawImage(c, 0, 0, o.w, H); shots.push([l, q]); };
for (const km of o.at) {
  P.walk(false, 1); P.eye.up = 1.7; void P.seek(km * 1000); let there = false; for (let k = 0; k < 20000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250; } if (!there) { out.push(`${km} km: NOT there`); continue; }
  for (let k = 0; k < 40; k++) { P.step(1 / 60); await rest(30); }
  const h = P.where(), yaw = P.eye.yaw, L = P.works.all.filter((w) => w.site.kind.startsWith(o.kind)).map((w) => { const x = w.site.x - h.x, z = w.site.z - h.z, a = Math.atan2(x, z) - yaw; return { w, d: Math.hypot(x, z), a: Math.atan2(Math.sin(a), Math.cos(a)) }; }).filter((q) => q.d < o.near).sort((a, b) => a.d - b.d);
  out.push(`${km} km: ${L.map((q) => `${JSON.stringify(q.w.site.kind)} ${q.d.toFixed(0)} m off, turned ${((-q.a * 180) / Math.PI).toFixed(0)}, ${q.w.tall?.toFixed(0)} tall, ${q.w.reach?.toFixed(0)} wide`).join("; ") || "none near"}`);
  shot(`${km} km, as one has it`); if (L[0]) { P.eye.yaw = yaw + L[0].a; shot(`${km} km, turned to it`); P.eye.yaw = yaw; }
}
const cols = 4, s = document.createElement("canvas"); s.width = cols * o.w; s.height = H * Math.ceil(shots.length / cols); const g = s.getContext("2d"); shots.forEach(([l, q], i) => { const x = (i % cols) * o.w, y = Math.floor(i / cols) * H; g.drawImage(q, x, y); g.fillStyle = "#fff"; g.fillRect(x, y, 200, 18); g.fillStyle = "#000"; g.font = "13px sans-serif"; g.fillText(l, x + 4, y + 14); });
if (shots.length) window.pictures[o.name] = s.toDataURL("image/jpeg", 0.85).split(",")[1]; return out.join("\n");
