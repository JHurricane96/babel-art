// A question for walk.mjs ask (put by run.mjs, which sets O): does an animal stand in a wall, or go through one? We go by each place of the day where something is built, without a picture, and ask of each animal about there twice a second whether what is built rises over it
// where its middle is (`works.built` in squares of 1.5 m: whoever is told has a wall, a tower or a roof over that square). Who lives there (a cock at its door, sheep in their field) and people are told apart, for some of them belong under a roof.
// from, to: km of the day; pace; before, after: from so far before a place to so far behind it (m); high: so much over the ground is a wall (m)
const o = { from: 0, to: 60, pace: 6, before: 160, after: 60, high: 0.5, most: 99, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const W = P.works, H = P.herds, g = P.parts.grids, dt = 1 / 30, sites = []; for (const q of [...W.plots].sort((a, b) => a.s - b.s)) { const d = await P.dayAt(q.s); if (d < o.from * 1000 || d > o.to * 1000) continue; const l = sites[sites.length - 1]; if (l && d - l.to < o.before + 40) (l.to = d), l.n++; else sites.push({ from: d, to: d, n: 1 }); }
let asked = 0, bad = 0, homely = 0, lost = 0;
for (const s of sites.slice(0, o.most)) {
  P.walk(false, o.pace); const at = Math.max(0, s.from - o.before); void P.seek(at); let there = false; for (let k = 0; k < 6000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - at) < 250) { there = true; break; } }
  if (!there) { out.push(`${(s.from / 1000).toFixed(2)} km: NOT there`); if (++lost > 1) break; continue; } lost = 0; /* (two places one after the other: past the end of the day's way) */
  P.walk(true, o.pace); const told = new Map();
  for (let k = 0; k < (30 * (s.to - at + o.after)) / o.pace + 900 && P.where().day < s.to + o.after; k++) {
    P.onward(dt); P.set({ time: P.time() + dt }); if (k % 5 === 0) await rest(); if (k % 15) continue; const t = P.time(), w = P.walker();
    for (const h of H.all) { if (h.until !== undefined || h.herd.constructor.name === "Member" || /^folk|walker|rider/.test(h.kind)) continue; h.herd.animals.forEach((a, i) => { const m = a.at(t); asked++; const top = W.built(m.x, m.z, 0), y = g.height(m.x, m.z); if (!(top > y + o.high) || (m.y ?? y) > top - 0.3) return; const key = `${h.site} ${h.kind} ${i}`, q = told.get(key) ?? { kind: h.kind, home: !!h.of, scene: h.show?.id, n: 0, high: 0, near: 1e9, at: P.where().day }; q.n++; q.high = Math.max(q.high, top - y); q.near = Math.min(q.near, Math.hypot(m.x - w.x, m.z - w.z)); told.set(key, q); }); }
  }
  const l = [...told.values()], own = l.filter((q) => q.home); homely += own.length; bad += l.length - own.length; const say = (q) => `${q.kind}${q.scene ? ` (${q.scene})` : ""} from ${(q.at / 1000).toFixed(2)} km for ${(q.n / 2).toFixed(1)} s, ${q.high.toFixed(1)} m of wall over it, ${q.near.toFixed(0)} m off`;
  if (l.length) out.push(`${(s.from / 1000).toFixed(2)} km${s.n > 1 ? ` (${s.n} places)` : ""}: ${l.length > own.length ? `BAD ${l.filter((q) => !q.home).map(say).join("; ")}` : ""}${own.length ? ` who lives there: ${own.map(say).join("; ")}` : ""}`);
}
ch.port1.close(); out.unshift(`${bad} animals in a wall, and ${homely} who live there (look at those); ${sites.length} stretches, ${asked} times asked`); return out.join("\n");
