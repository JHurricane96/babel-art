// A question for walk.mjs ask (put by run.mjs, which sets O): does each of the day's great scenes (wild/stage.ts; all for which the three stop, or `names`: ["hunt"]) find a place, and does it begin and come to its best? Nothing is drawn, so it is quick: about as long as the jumps take.
// from: so far before each it is come to by a jump (m, 640 as one who walks there; 270 as one who jumps right before it). pace: 6. at: [1, 4]: only these of the list. Told of each: where it was put, why there or why nowhere (`Stage.why`), when it began, how far off it was at its best, and how far to the side of the picture (1: its edge).
const o = { from: [640], pace: 6, names: undefined, at: undefined, secs: 130, wait: 110, draws: 3, slow: 1, ...O }, out = [], st = P.herds.stage, cam = P.parts.cam, g = P.parts.grids, r = (v) => Math.round(v), v3 = cam.position.clone();
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
// (slow: the stage gets so many times less of each picture to look and go through in, as on a machine that is so much slower: what is in time here was not on the laptop, which is half as fast at it)
const much = st.much; if (o.slow !== 1) st.much = () => (much?.() ?? 5) / o.slow;
// (a picture is drawn every so many seconds of the walk, `draws`: the page once stopped in what it draws, and none of the checks saw it, for they only walked)
const faults = new Set();
const all = [...st.planned].filter((p) => (o.names ? o.names.includes(p.scene) : p.stop || st.of(p)?.size === "great")).sort((a, b) => a.s - b.s), some = o.at ? o.at.map((i) => all[i]).filter(Boolean) : all; let well = 0, n0 = 0;
const first = (st.asDay ??= new Map()); // (each as the day has it, however often it has been asked)
for (const p of some) { if (!first.has(p)) first.set(p, { ...p }); const was = first.get(p); for (const from of o.from) {
  // (as if we had never been here)
  for (const q of st.on) if (q.p.seed === p.seed) q.over = true; P.step(1e-3); for (const k of Object.keys(p)) if (!(k in was)) delete p[k]; Object.assign(p, was), st.placed.delete(p), st.had.delete(p), st.first?.delete(p);
  const s0 = p.s, to = Math.max(20, s0 - from); let km = await P.dayAt(to), there = false; P.walk(false, o.pace);
  for (let n = 0; n < 4; n++) { const t0 = performance.now(); there = false; void P.seek(km); for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km) < 250) { there = true; break; } } const by = to - P.mark(); if (!there) break; if (Math.abs(by) < 40) break; km += by; }
  const name = `${p.scene} (${p.cast.map(([k, n]) => `${n} ${k}`).join(", ")}) ${(s0 / 1000).toFixed(2)} km, from ${from} m`; if (!there) { out.push(`NOT there ${name}`); continue; }
  for (let k = 0; k < 400 && (P.busy() || k < 40); k++) (P.step(1e-3), await rest(8));
  P.walk(true, o.pace); let s, best, why = "", placed; n0++;
  for (let k = 0; k < 30 * o.secs && !best; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); if (o.draws && k % (30 * o.draws) === 0) try { P.draw(0); } catch (e) { if (faults.size < 5) faults.add(`${name}: ${e?.stack?.split("\n").slice(0, 3).join(" ") ?? e}`); } const t = P.time(); if (!why && st.why && (st.placed.has(p) || (st.had.get(p) ?? 0) > t + 3)) (why = st.said?.get(p) ?? st.why), (placed = st.placed.has(p)); s ??= st.on.find((q) => q.p === p || (q.scene.name === p.scene && q.p.seed === p.seed));
    // (the camera turns to it by and by: without that it seemed beside the picture)
    if (s?.begun !== undefined && t > s.begun + s.scene.best - 4) P.pose(1 / 30);
    if (s?.begun !== undefined && t >= s.begun + s.scene.best) { P.pose(0.2); const h = s.play.about?.() ?? s.play.home, w = P.walker(), q = v3.clone().set(h.x - P.origin().x, g.height(h.x, h.z) + 1.2, P.origin().z - h.z), d = Math.hypot(h.x - w.x, h.z - w.z); q.project(cam); best = { d, u: q.z > 1 ? 9 : q.x, on: P.mark(), by: s.p.spot && Math.hypot(h.x - s.p.spot[0], h.z - s.p.spot[1]) };
      // (and who hunts, each: how far off, how far to the side, how much of the picture's height)
      if (p.scene === "hunt" || p.scene === "ring") best.who = s.play.animals.filter((a) => /^(bear|wolf|lion|cheetah|leopard|snow-|puma|jaguar|tiger|hyena|coyote|jackal|lynx|caracal|red-fox|fox)/.test(a.kind)).map((a) => { const m = a.at(t), q = v3.clone().set(m.x - P.origin().x, g.height(m.x, m.z) + 0.6, P.origin().z - m.z), d = Math.hypot(m.x - w.x, m.z - w.z); q.project(cam); return `${a.kind} ${d.toFixed(0)} m ${q.z > 1 ? "behind" : q.x.toFixed(2)} ${((90 * a.size) / d).toFixed(1)}%`; }).slice(0, 4).join(", "); }
    if (!s && P.mark() > s0 + 90) break; if (s && s.begun === undefined && P.mark() > s.p.s + 40) break; }
  P.walk(false); const ok = best && Math.abs(best.u) < 1; well += ok ? 1 : 0;
  out.push(`${ok ? "ok " : "BAD"} ${name}: ${placed === undefined ? "never asked for" : placed ? `put at ${(p.s / 1000).toFixed(2)}${String(p.cast) === String(was.cast) ? "" : ` as ${p.cast.map(([k, n]) => `${n} ${k}`).join(", ")}`}` : "NO PLACE"}; ${best ? `at its best ${best.d.toFixed(0)} m off, ${best.u.toFixed(2)} to the side, seen from ${(best.on / 1000).toFixed(3)}${best.by === undefined ? "" : `, ${best.by.toFixed(0)} m from where the rehearsal had it`}${best.who ? `; ${best.who}` : ""}` : s ? (s.begun === undefined ? "on, but NOT begun" + (s.missed ? ", too late" : "") : "begun, not at its best") : "NOT on"}${s?.note ? `; ${s.note}` : ""}\n      ${st.said?.get(p) || why}`);
} }
st.much = much; ch.port1.close(); for (const f of faults) out.unshift(`BAD, an error in what is drawn: ${f}`);
return [`${well} of ${n0} well`, ...out].join("\n");
