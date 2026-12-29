// A question for walk.mjs ask (put by run.mjs, which sets O): where along a day do we meet a kind of animal or people, and how close? For choosing places to look at; no picture is drawn.
// at: [[km, metres], ...]: come to every `every` metres of that stretch and walked `secs` seconds; `kind` (a regular expression) of the herds asked for. Told: the nearest it came while in the view, where, how many seconds after the coming.
const o = { at: [], every: 300, secs: 30, kind: "camel", far: 120, ...O }, re = new RegExp(o.kind), out = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
for (const [km, long] of o.at) for (let at = km * 1000; at < km * 1000 + long; at += o.every) {
  P.walk(false); void P.seek(at); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - at) < 200; } if (!there) { out.push(`${at} NOT there`); continue; }
  P.walk(true, 1); const best = new Map(); for (let k = 0; k < o.secs * 30; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 6) continue; await rest(); const me = P.where();
    for (const h of P.herds.all) if (re.test(h.kind)) for (const a of h.herd.animals) { const q = a.at(P.time()), dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), t = Math.atan2(dx, dz) - P.eye.yaw; if (d < o.far && Math.cos(t) > 0.85 && d < (best.get(h)?.d ?? 1e9)) best.set(h, { d, s: k / 30, km: me.day / 1000, n: h.herd.animals.length }); } }
  for (const [h, b] of best) out.push(`from ${(at / 1000).toFixed(2)}: ${h.kind} x${b.n}, ${b.d.toFixed(0)} m off after ${b.s.toFixed(0)} s, ${b.km.toFixed(3)} km`); }
P.walk(false); ch.port1.close(); return out.join("\n");
