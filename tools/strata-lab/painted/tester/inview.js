// A question for walk.mjs ask (put by run.mjs, which sets O): how long are the three out of the picture while one walks, at this picture's shape? at: [[km, pace, seconds]]; the first `skip` s after a jump are left out. Nothing is drawn; by angles only: what stands before them is not looked at.
// Told of each stretch: how much of the time none of them is in the picture, how much only some are, and the longest time with none, from where. Give it the owner's shape: a phone upright is --lite --w=452 --h=510.
const o = { at: [], skip: 3, wait: 150, ...O }, out = [], c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n)); let N = 0, none = 0, some = 0;
P.quiet(true);
for (const [km, pace = 1, secs = 30] of o.at) {
  const t0 = performance.now(); P.walk(false, pace); P.eye.up = 1.7; void P.seek(km * 1000); let ok = false; for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { ok = true; break; } }
  if (!ok) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); let n = 0, a = 0, b = 0, run = 0, most = 0, at = "", from = 0; const steps = 30 * secs, kms = P.where().day;
  for (let k = 0; k < steps; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); P.pose(1 / 30); if (k % 5 === 0) await rest(); if (k < o.skip * 30) continue; const m = P.where(), us = P.herds.party, t = P.time(), half = Math.atan(Math.tan((P.parts.cam.fov * Math.PI) / 360) * (c.width / c.height)); n++;
    const inn = us ? us.filter((u) => { const q = u.at(t), d = Math.atan2(q.x - m.x, q.z - m.z) - P.eye.yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half; }).length : 0;
    if (inn === 0) { a++; if (!run) from = m.day / 1000; run++; if (run > most) { most = run; at = from.toFixed(3); } } else { run = 0; if (inn < 3) b++; }
  }
  N += n; none += a; some += b; out.push(`${most > 60 ? "SEE" : "ok "} ${km} km, ${pace}x: none ${((100 * a) / n).toFixed(0)}%, some ${((100 * b) / n).toFixed(0)}% of ${secs - o.skip} s; longest with none ${(most / 30).toFixed(1)} s${most ? ` from ${at} km` : ""}; ${((P.where().day - kms) / secs).toFixed(2)} m of the day a second`);
}
P.walk(false); P.quiet(false);
return `${out.join("\n")}\nall: none ${((100 * none) / N).toFixed(1)}%, some ${((100 * some) / N).toFixed(1)}%`;
