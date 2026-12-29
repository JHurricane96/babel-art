// A question for walk.mjs ask (put by run.mjs, which sets O): what do the animals' scenes cost the page's own thread? We walk a stretch without a picture, and time every step: all of it, the herds', the stage's (wild/stage.ts), of that the search for a place, and each scene's own playing. Told: the middle and the worst of each,
// and what went on in the worst ones: a step above some 8 ms on the owner's laptop is a picture that comes late. With `off`: the same stretch again with none of them. at: [[km, pace, metres], ...]
const o = { at: [], wait: 110, worst: 6, off: true, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const H = P.herds, S = H.stage, now = {}, wrap = (x, name, as) => { const f = x[name]; if (typeof f !== "function") return; x[name] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { now[as] = (now[as] ?? 0) + performance.now() - t; } }; };
wrap(H, "step", "herds"), wrap(S, "step", "stage"), wrap(S, "searching", "search"), wrap(S, "byHand", "by hand");
for (const n in S.scenes) { const s = S.scenes[n], make = s.make; s.make = (...a) => { const t = performance.now(), p = make(...a); now[`make ${n}`] = performance.now() - t; const live = p.live; p.live = function (...b) { const t = performance.now(); live.apply(this, b); now.play = (now.play ?? 0) + performance.now() - t; now[`play ${n}`] = (now[`play ${n}`] ?? 0) + performance.now() - t; }; return p; }; }
const f1 = (v) => v.toFixed(2), of = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(q * (l.length - 1))] ?? 0;
for (const [km, pace = 1, metres = 1000] of o.at) for (const off of o.off ? [false, true] : [false]) {
  S.off = off; P.walk(false, pace); P.eye.up = 1.7; const t0 = performance.now(); void P.seek((km + 6) * 1000); await rest(1500); void P.seek(km * 1000); let there = false; for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  P.walk(true, pace); const from = P.where().day, all = []; for (let k = 0; k < 30 * 600 && P.where().day < from + metres; k++) {
    for (const n in now) delete now[n]; const t = performance.now(); P.step(1 / 30); const step = performance.now() - t; P.set({ time: P.time() + 1 / 30 }); if (k > 30) all.push({ step, on: S.on.length, ...now, s: P.where().day }); if (k % 4 === 0) await rest(); if (k % 30 === 0 && P.busy() && !P.ready()) await rest(20);
  }
  P.walk(false); const q = (n) => { const l = all.map((a) => a[n] ?? 0); return `${n} ${f1(of(l, 0.5))} / ${f1(of(l, 0.95))} / ${f1(of(l, 0.999))} / ${f1(Math.max(...l))}`; };
  out.push(`${km} km, ${pace}x, ${metres} m, ${off ? "WITHOUT the scenes" : "with the scenes"}: ${all.length} steps; ms, middle / 95 % / 99.9 % / most: ${["step", "herds", "stage", "search", "play"].map(q).join("; ")}`);
  if (!off) for (const a of [...all].sort((a, b) => (b.herds ?? 0) - (a.herds ?? 0)).slice(0, o.worst)) out.push(`   herds ${f1(a.herds)} at ${(a.s / 1000).toFixed(3)} km, ${a.on} on: ${Object.entries(a).filter(([n, v]) => !["step", "herds", "on", "s"].includes(n) && v > 0.3).map(([n, v]) => `${n} ${f1(v)}`).join(", ")}`);
}
S.off = false; ch.port1.close(); return out.join("\n");
