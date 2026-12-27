// A question for walk.mjs ask (put by run.mjs, which sets O): do the cloaks hang on the three? Comes to each place as by the bar, walks without a picture, and at every step asks of each cloak how high its highest point is over the ground they tread, against where a cloak's collar lies as it hangs (1.5 m, lengths of a body 1.75 m tall).
// at: [[km, pace, seconds], ...]. More than `over` (0.25 m) above that, so above the head, is BAD: a cloak blown up, folded over or fallen apart (28 December, 2.87 km). Also told: how far the furthest point is from the feet. Not seen: a cloak through a leg, an arm or a neighbour.
// (The clock of the page goes on in `draw` alone: without a picture it has to be put on by hand, or everybody stands where they stood. The first runs of 27 December, before 11:40 UTC, did not, and their "ok" says nothing.)
const o = { at: [], neck: 1.5, over: 0.25, wait: 110, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const bell = window.setTimeout, hush = window.clearTimeout, off = new Set(); let rung = 0;
window.setTimeout = (f, n = 0, ...a) => { if (n > 1000 || typeof f !== "function") return bell.call(window, f, n, ...a); const id = -++rung; void rest(n).then(() => off.delete(id) || f(...a)); return id; };
window.clearTimeout = (id) => (id < 0 ? void off.add(id) : hush.call(window, id));
for (const [km, pace = 1, secs = 15] of o.at) {
  const t0 = performance.now(); P.walk(false, pace); P.eye.up = 1.7; void P.seek(km * 1000); let there = false;
  for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); const w = [0, 1, 2].map(() => ({ up: -9, when: 0, far: 0, n: 0, first: undefined })); let seen = 0;
  for (let k = 0; k < 30 * secs; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest();
    P.party.all.forEach((m, i) => { const c = m.cloth, q = c?.P; if (!q || !(c.now >= 0)) return; seen++; const a = m.w.pose(c.now).at; let up = -9, far = 0; for (let j = 0; j < c.n * 3; j += 3) { up = Math.max(up, q[j + 1] - a[1]); far = Math.max(far, Math.hypot(q[j] - a[0], q[j + 1] - a[1], q[j + 2] - a[2])); } const e = w[i]; if (up > e.up) (e.up = up), (e.when = k / 30); e.far = Math.max(e.far, far); if (up > o.neck + o.over) e.n++, (e.first ??= k / 30); });
  }
  P.walk(false); const is = w.some((e) => e.n);
  out.push(`${!seen ? "?? " : is ? "BAD" : "ok "} ${km} km, ${pace}x, ${secs} s: ${w.map((e, i) => `${["red", "yellow", "blue"][i]} up to ${(e.up - o.neck).toFixed(2)} m over the collar (after ${e.when.toFixed(1)} s), ${e.far.toFixed(2)} m from the feet${e.n ? `, above it ${(e.n / 30).toFixed(1)} s from ${e.first.toFixed(1)} s on` : ""}`).join("; ")}`);
}
window.setTimeout = bell; window.clearTimeout = hush; await new Promise((f) => bell(f, 50)); ch.port1.close(); return out.join("\n");
