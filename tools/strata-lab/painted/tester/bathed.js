// A question for walk.mjs ask (put by run.mjs, which sets O): do those who bathe, wade or drink stand in water one can see? At so many seconds after a scene of that name began, of each animal: how deep the scene thinks it is there, how deep the bed really lies, what the land calls the place, and whether water is drawn there.
// at: [[km of the road, pace, seconds], ...]; scene: "bathing"; when: [8, 15, 25].
const o = { at: [], scene: "bathing", when: [8, 15, 25], wait: 300, ...O }, out = [], st = P.herds.stage, g = P.parts.grids, rest = (n = 0) => new Promise((f) => setTimeout(f, n));
for (const [from, pace = 1, secs = 120] of o.at) {
  let km = from, there = false; P.walk(false, pace);
  for (let n = 0; n < 3; n++) { const t0 = performance.now(); there = false; void P.seek(km * 1000); for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } } const by = from - P.mark() / 1000; if (!there || Math.abs(by) < 0.05) break; if (n < 2) km += by; }
  if (!there) { out.push(`${from} km: NOT there`); continue; }
  for (let k = 0; k < 400 && (P.busy() || k < 40); k++) (P.step(1e-3), await rest(10));
  P.walk(true, pace); const told = new Set();
  for (let k = 0; k < 30 * secs; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); if (k % 6) continue; P.pose(0.2); const t = P.time();
    for (const s of st.on) if (s.scene.name === o.scene && s.begun !== undefined) for (const w of o.when) if (t - s.begun >= w && !told.has(s.id + w)) {
      told.add(s.id + w); const place = st.house.place; out.push(`${s.id}, ${w} s: ` + s.play.animals.map((a, i) => { const m = a.at(t), q = s.play.all?.[i], to = q?.to; return `${to ? `[${Math.hypot(to[0] - m.x, to[1] - m.z).toFixed(1)} m from its place, ${place.deep(...to).toFixed(2)} deep there, ${q.b?.is ?? ""} ${q.b?.busy ?? ""}] ` : ""}${a.kind} thinks ${place.deep(m.x, m.z).toFixed(2)}, bed ${g.bed(m.x, m.z).toFixed(2)}, kind ${g.kind(m.x, m.z)}, film ${g.film(m.x, m.z)}, land ${g.height(m.x, m.z).toFixed(2)}, stands at ${m.y === undefined ? "the land" : m.y.toFixed(2)}`; }).join("; "));
    }
  }
}
return out.join("\n");
