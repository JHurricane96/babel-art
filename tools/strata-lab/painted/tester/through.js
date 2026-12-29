// A question for walk.mjs ask (put by run.mjs, which sets O): does anybody of a great scene (wild/stage.ts) go through somebody who does not belong to it, or through the three? Nothing is drawn. Told of each scene: the nearest two came to each other (middle to middle, m), who they were and when; BAD under `near` (0.8 m). `inner`: the nearest two within the scene itself (a hunter has its prey by the haunch: not BAD).
// from: so far before each it is come to by a jump. pace: 6. names, at: only these.
const o = { from: 250, pace: 6, near: 0.8, names: undefined, at: undefined, wait: 60, secs: 110, ...O }, out = [], st = P.herds.stage, began = performance.now();
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const all = [...st.planned].filter((p) => (o.names ? o.names.includes(p.scene) : p.stop || st.of(p)?.size === "great")).sort((a, b) => a.s - b.s), some = o.at ? o.at.map((i) => all[i]).filter(Boolean) : all; let bad = 0;
for (const p of some) {
  const s0 = p.s, km = await P.dayAt(Math.max(20, s0 - o.from)); let there = false; P.walk(false, o.pace); void P.seek(km);
  for (let k = 0, t0 = performance.now(); performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km) < 250) { there = true; break; } }
  const name = `${p.scene} ${(s0 / 1000).toFixed(2)} km`; if (!there) { out.push(`NOT there ${name}`); continue; }
  for (let k = 0; k < 400 && (P.busy() || k < 40); k++) (P.step(1e-3), await rest(8));
  P.walk(true, o.pace); let s, min = { d: 1e9 }, inner = { d: 1e9 }, under = 0, met = new Set();
  for (let k = 0; k < 30 * o.secs; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); const t = P.time(); s ??= st.on.find((q) => q.p === p || (q.scene.name === p.scene && q.p.seed === p.seed)); if (!s) { if (P.mark() > s0 + 250) break; continue; } if (s.over || (s.begun !== undefined && t > s.begun + s.scene.best + 12)) break; if (k % 3) continue;
    const own = new Set(s.play.animals), mine = s.play.animals.map((a) => ({ k: a.kind, m: a.at(t) })), rest1 = P.herds.all.flatMap((h) => h.herd.animals.filter((a) => !own.has(a)).map((a) => ({ k: h.site === -9 ? "one of the three" : (a.kind ?? h.kind ?? h.name ?? "?"), a })));
    for (const { k: k1, m } of mine) for (const { k: k2, a } of rest1) { const q = a.at(t), d = Math.hypot(q.x - m.x, q.z - m.z); if (d < o.near) (under++, met.add(`${k1} and ${k2}`)); if (d < min.d) min = { d, k1, k2, t: s.begun === undefined ? "before it began" : `${(t - s.begun).toFixed(1)} s after it began` }; }
    for (let i = 0; i < mine.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(mine[i].m.x - mine[j].m.x, mine[i].m.z - mine[j].m.z); if (d < inner.d) inner = { d, k1: mine[i].k, k2: mine[j].k }; }
  }
  if (min.d < o.near) bad++;
  out.push(`${!s ? "NOT on" : min.d < o.near ? "BAD" : "ok "} ${name}: ${min.d > 1e8 ? "nobody else near" : `nearest ${min.d.toFixed(2)} m, ${min.k1} and ${min.k2}, ${min.t}`}${under ? `; under ${o.near} m ${under} times: ${[...met].slice(0, 5).join(", ")}` : ""}; within it ${inner.d > 1e8 ? "-" : `${inner.d.toFixed(2)} m, ${inner.k1} and ${inner.k2}`}`);
}
return [`${bad} of ${some.length} go through somebody`, ...out, `(${((performance.now() - began) / 1000).toFixed(1)} s)`].join("\n");
