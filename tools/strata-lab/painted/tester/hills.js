// A question for walk.mjs ask (put by run.mjs, which sets O): does the hills' shadow jump when land is laid anew under it? (The tester, 29 December: on the floating islands a whole slope went from shadow to sun between two pictures.)
// We walk a stretch as the page goes; at each laying that takes the old one's place three pictures from the very same place: before (A), after (B), and after with the hills' shadows worked out for where the sun stood when those before were (C).
// How much of the picture changes from A to B is what one sees jump; how much less from A to C is the shadow's part in it. at: [[day's km, pace, metres], ...]; shots: so many of the worst are kept (with --out=PATH)
const o = { at: [], wait: 120, least: 24, shots: 2, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
const { light, grids } = P.parts, view = document.getElementById("view"), q = document.createElement("canvas"); q.width = 640; q.height = 360; const g = q.getContext("2d", { willReadFrequently: true });
const pic = () => { P.draw(0); P.draw(0); g.drawImage(view, 0, 0, 640, 360); return g.getImageData(0, 0, 640, 360).data; }, apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 3 * o.least) n++; return (400 * n) / a.length; };
const swap = grids.swap, inn = light.hillsIn, turn = light.turn, deg = 180 / Math.PI; let A, was, over = 1, drawing = false, shots = 0, sweeps = [], metre = () => 0;
grids.swap = function (gi, ...a) { if (!drawing && gi < 2) (drawing = true), (A = pic()), (was = { gi, sun: light.marched.angleTo(light.dir) * deg, over }), (drawing = false); return swap.call(this, gi, ...a); };
light.hillsIn = function (i, soft) { if (soft && over < 1) sweeps.push(over); if (soft) over = 0; return inn.call(this, i, soft); }; light.turn = function (by) { over = Math.min(1, over + by); return turn.call(this, by); };
for (const [km, pace = 6, metres = 1000] of o.at) {
  const t0 = performance.now(); P.walk(false, pace); P.eye.up = 1.7; void P.seek(km * 1000); let there = false; for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } } if (!there) { out.push(`${km} km: NOT there`); continue; }
  metre = () => { const w = P.walker(); return w.mark(w.along); }; P.walk(true, pace); const from = metre(); A = was = undefined; sweeps = []; let k = 0, some = 0; const most = Math.ceil((metres / (1.4 * pace)) * 45) + 600;
  for (; k < most && metre() < from + metres; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); P.draw(1 / 30); await rest(k % 3 ? 0 : 4);
    if (!was) continue; const { gi, sun, over: o1 } = was, B = pic(); if (o.shots > shots) await shot(`${km}-${some}-B`);
    light.hillsOf(gi, null, 0, 1, light.marched); inn.call(light, gi, false); const C = pic(), ab = apart(A, B), ac = apart(A, C); if (o.shots > shots) shots++, await shot(`${km}-${some}-C`);
    out.push(`${km} km + ${(k / 30).toFixed(0)} s, ${(metre() / 1000).toFixed(3)} km of the road: ${gi ? "middle" : "fine"} land laid; the sun ${sun.toFixed(2)} degrees on from where the shadows had it${o1 < 1 ? `, the last ones only ${Math.round(100 * o1)} % in` : ""}; changes at once: ${ab.toFixed(2)} % of the picture, with the sun as it was ${ac.toFixed(2)} %`); some++; A = was = undefined;
  }
  out.push(`${km} km, ${pace}x: ${Math.round(metre() - from)} m from ${(from / 1000).toFixed(3)} km of the road, ${k} steps, ${some} layings; ${sweeps.length} of the sun's own rounds began to come in before the last were in${sweeps.length ? ` (${Math.round(100 * Math.min(...sweeps))} %)` : ""}`);
}
Object.assign(grids, { swap }); Object.assign(light, { hillsIn: inn, turn });
return out.join("\n");
