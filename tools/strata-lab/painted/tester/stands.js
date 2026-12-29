// A question for walk.mjs ask (put by run.mjs, which sets O): does the walk go on after a jump? at: [km, ...]; `paces`. Told: how long the coming took (`wait` seconds at most) and whether it was ready, then how far the day went in `secs` seconds of walking at each pace. No picture.
const o = { at: [], paces: [1, 30], secs: 6, wait: 200, ...O }, out = [], rest = (n = 0) => new Promise((f) => setTimeout(f, n));
for (const km of o.at) {
  const t0 = performance.now(); P.walk(false); void P.seek(km * 1000); let there = false; for (let k = 0; performance.now() - t0 < o.wait * 1000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250; }
  const l = [`${km} km: ${there ? "there" : "NOT there"} after ${((performance.now() - t0) / 1000).toFixed(0)} s, ready ${P.ready()}, aim ${P.aim()}, day ${(P.where().day / 1000).toFixed(3)}`];
  for (const p of o.paces) { P.walk(true, p); const a = P.where(); for (let k = 0; k < o.secs * 30; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); } const b = P.where(); l.push(`${p}x: ${(b.day - a.day).toFixed(1)} m of the day, ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)} m of land`); }
  out.push(l.join("; ")); }
P.walk(false); return out.join("\n");
