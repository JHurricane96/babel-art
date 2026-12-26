// A question for walk.mjs ask (put by run.mjs, which sets O): how fast does the walk really go, second by second, after a jump and from standing? at: [[km, pace], ...], secs; nothing drawn. Metres of the day in each second, and how far the party's middle is before us.
const o = { at: [[10, 6]], secs: 12, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = () => new Promise((f) => { calls.push(f); ch.port2.postMessage(0); });
for (const [km, pace] of o.at) { P.walk(false); P.eye.up = 1.7; void P.seek(km * 1000); for (let k = 0; k < 6000; k++) { await new Promise((f) => setTimeout(f, 5)); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 200) break; }
  P.walk(true, pace); P.quiet(true); const r = []; let was = P.where().day; for (let k = 1; k <= 30 * o.secs; k++) { P.step(1 / 30); P.draw(1 / 30); if (k % 30 === 0) { const d = P.where().day; r.push((d - was).toFixed(1)); was = d; } if (k % 3 === 0 || P.busy()) await rest(); } P.quiet(false); P.walk(false);
  out.push(`${km} km, ${pace}x: ${r.join(" ")} m in each second`); }
ch.port1.close(); return out.join("\n");
