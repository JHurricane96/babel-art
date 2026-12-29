// A question for walk.mjs ask (put by run.mjs, which sets O): does the way go over the bridges, or beside them? A small bridge over a stream is laid straight from bank to bank (works.ts), the way under it bends as it likes, and the three walk the way.
// Jumps along the day (from, to, every: km), waits for the bridges near there, and asks at every half metre of each how far the way is from its middle line. `half`: half the width of the planks (0.55 to 0.85 m by the model; 0.8), `over`: so much more is BAD.
// No picture and no walking: some 15 s a place in software, a whole day in 20 to 25 minutes. Not seen: the bridges of the road itself (decks.ts: road by its own line), and what the three do of their own beside the way (up to 0.5 m more).
const o = { from: 0.3, to: 47, every: 0.5, half: 0.8, over: 0.2, wait: 60, all: 1000, ...O }, out = [], known = new Set(), t0 = performance.now();
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const bell = window.setTimeout, hush = window.clearTimeout, off = new Set(); let rung = 0;
window.setTimeout = (f, n = 0, ...a) => { if (n > 1000 || typeof f !== "function") return bell.call(window, f, n, ...a); const id = -++rung; void rest(n).then(() => off.delete(id) || f(...a)); return id; };
window.clearTimeout = (id) => (id < 0 ? void off.add(id) : hush.call(window, id));
let bad = 0, came = 0, missed = 0; P.walk(false, 1);
for (let km = o.from; km < Math.min(o.to, P.long() / 1000); km += o.every) {
  if (performance.now() - t0 > o.all * 1000) { out.push(`no time left from ${km.toFixed(1)} km on`); break; }
  const t = performance.now(); void P.seek(km * 1000); let there = false;
  for (let k = 0; performance.now() - t < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { missed++; continue; } came++;
  for (let k = 0, still = 0, n = -1; k < 80 && still < 12; k++) { P.step(1 / 60); await rest(50); still = P.works.all.length === n ? still + 1 : 0; n = P.works.all.length; }
  for (const w of P.works.all) if (w.site.over) {
    const [ax, az, bx, bz] = w.site.over, L = Math.hypot(bx - ax, bz - az), id = `${ax.toFixed(0)} ${az.toFixed(0)}`; if (known.has(id) || w.s < 5 || w.s > 560) continue;
    let far = 0, where = 0, on = 0, n = 0; for (let s = w.s - L; s < w.s + L; s += 0.5) { const p = P.way(s), u = ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / L, v = Math.abs((p.x - ax) * (bz - az) - (p.z - az) * (bx - ax)) / L; if (u < 3 || u > L - 3 || v > 30) continue; n++; if (v > o.half) on += 0.5; if (v > far) (far = v), (where = u); }
    if (!n) continue; known.add(id); const is = far > o.half + o.over; bad += is; out.push(`${is ? "BAD" : "ok "} ${((P.where().day + w.s - P.where().along) / 1000).toFixed(2)} km, bridge ${L.toFixed(0)} m long: the way is up to ${far.toFixed(1)} m from its middle (${where.toFixed(0)} m along), ${on.toFixed(0)} m of it not on the planks; x ${((ax + bx) / 2).toFixed(0)}, z ${((az + bz) / 2).toFixed(0)}`);
  }
}
window.setTimeout = bell; window.clearTimeout = hush; await new Promise((f) => bell(f, 50)); ch.port1.close();
return `${bad} of ${known.size} bridges have the way beside them (${came} places come to, ${missed} not)\n` + out.join("\n");
