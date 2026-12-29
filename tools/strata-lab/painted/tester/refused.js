// A question for walk.mjs ask (put by run.mjs, which sets O): why is a scene of the day not put there? From each place, whatever is planned on the next `far` metres is looked for as the stage does it, and it is told how good the best place was, what its rehearsals were worth, and what it failed by. Nothing is drawn.
// at: [km, ...] (km of the road); far: 500; only: "hunt".
const o = { at: [], far: 500, only: "", wait: 300, ...O }, out = [], st = P.herds.stage, rest = (n = 0) => new Promise((f) => setTimeout(f, n));
for (const from of o.at) {
  let km = from, there = false; P.walk(false, 1);
  for (let n = 0; n < 3; n++) { const t0 = performance.now(); there = false; void P.seek(km * 1000); for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } } const by = from - P.mark() / 1000; if (!there || Math.abs(by) < 0.05) break; if (n < 2) km += by; }
  if (!there) { out.push(`${from} km: NOT there`); continue; }
  for (let k = 0; k < 60; k++) (P.step(1e-3), await rest(10));
  const w = P.walker(), me = P.mark(), l = st.all.filter((p) => p.s > me + 60 && p.s < me + o.far && (!o.only || p.scene === o.only)); out.push(`${(me / 1000).toFixed(2)} km of the road: ${l.length} planned before us`);
  for (const p of l) {
    const S = st.scenes[p.scene], s = w.of ? w.of(p.s) : p.s, tried = { n: 0, needs: 0, held: 0, unseen: 0 }, needs = S.needs, holds = st.holds, re = st.rehearsed, told = []; let most = 0;
    const scene = { ...S, needs: (q, g) => { const v = needs.call(S, q, g); tried.n++; if (v <= 0) tried.needs++; most = Math.max(most, v); return v; } }; st.holds = (...a) => { const v = holds.apply(st, a); if (v) tried.held++; return v; }; st.rehearsed = function* (...a) { const r = yield* re.apply(st, a); told.push(r ? `${r.worth.toFixed(2)} at ${Math.round(r.p.off ?? 0)} m` : "could not be made"); return r; };
    const H = st.house, S0 = H.sees, O0 = H.open, eye = [0, 0], free = [0, 0, 0]; H.sees = (...a) => { const v = S0.apply(H, a); eye[0]++; if (v) eye[1]++; return v; }; H.open = (...a) => { const v = O0.apply(H, a); free[0]++; free[1] += v; free[2] = Math.max(free[2], v); return v; }; const g = st.seek(scene, s, w, p.seed, p); let q = g.next(), n = 0; while (!q.done && n++ < 2e5) q = g.next(); st.holds = holds; st.rehearsed = re; H.sees = S0; H.open = O0;
    out.push(`  ${p.scene} at ${(p.s / 1000).toFixed(2)} (${p.cast.map((c) => c.join(" ")).join(", ")}): ${q.value ? "put" : "NOT put"}; ${tried.n} places asked, ${tried.needs} of them no good, the best ${most.toFixed(2)}, ${tried.held} held by another, ${eye[0]} looks at it and ${((100 * eye[1]) / Math.max(1, eye[0])).toFixed(0)}% of them free of land, free of trees ${(free[1] / Math.max(1, free[0])).toFixed(2)} (best ${free[2].toFixed(2)}); rehearsed: ${told.join(", ") || "not"}`);
  }
}
return out.join("\n");
