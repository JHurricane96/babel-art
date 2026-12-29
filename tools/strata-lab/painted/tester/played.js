// A question for walk.mjs ask (put by run.mjs, which sets O): is what the day has planned of its animals (wild/scout.ts) seen by whoever walks there (wild/stage.ts)? We walk a stretch without a picture, and for each planned scene of it ask: is it put on, and does whoever stands there appear before our eyes;
// is it begun; and at its best moment, how far off is it, how far aside, how high does its largest animal stand in the picture, and is anything between. SEEN: begun, in the picture at its best, nothing of the land between, 24 points high or more of 1080 (o.high),
// and 0.15% of the picture or more is really they (o.much, as `caught` has it: drawn with and without them; `much`: 0 asks for none of that and draws nothing). By their height alone a peacock behind lupins was seen, and nobody could find it in the picture.
// at: [[km, pace, metres], ...]; shots: so many pictures of best moments (with --out=PATH); every: every scene on a line, else only those that were not seen; draws: a picture is drawn every so many seconds of the walk, and any error in that is told first (0: none)
const o = { at: [], wait: 110, high: 24, much: 0.15, shots: 0, every: true, draws: 3, ...O }, out = [], ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
// (whatever is not in the table is told as a metre: the hares were, at first, and a hare of a metre is always seen)
const S = P.herds.stage, dt = 1 / 30, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), house = S.house, sum = { planned: 0, seen: 0, put: 0, begun: 0 }, why = {}, faults = new Set(); let shots = 0;
// (how high such an animal stands at the shoulder, m: near enough to say whether one sees it)
const tall = { elephant: 3.2, giraffe: 4.6, camel: 2.1, bison: 1.8, moose: 2, rhino: 1.7, hippo: 1.5, buffalo: 1.6, bear: 1.2, "bear-white": 1.4, horse: 1.5, zebra: 1.4, wildebeest: 1.4, stag: 1.4, hind: 1.2, caribou: 1.2, oryx: 1.2, cow: 1.4, lion: 1.1, lioness: 1, tiger: 1, ibex: 0.9, goat: 0.8, sheep: 0.8, wolf: 0.85, hyena: 0.85, boar: 0.9, puma: 0.7, leopard: 0.7, jaguar: 0.75, "snow-leopard": 0.65, cheetah: 0.85, gazelle: 0.8, pronghorn: 0.95, lynx: 0.6, fox: 0.4, hare: 0.35, piglet: 0.35, peacock: 1.2, flamingo: 1.4, heron: 1, egret: 0.8, seal: 0.6, jackal: 0.45, coyote: 0.6, caracal: 0.5, warthog: 0.75, marmot: 0.3, "prairie-dog": 0.3, meerkat: 0.3, crane: 1.3, peahen: 0.8, cub: 0.45, calf: 0.8, muskox: 1.4 }, high = (a) => (tall[a.kind] ?? tall[a.kind.split("-").at(-1)] ?? tall[a.kind.split("-")[0]] ?? 1) * (a.size ?? 1);
const view = document.getElementById("view");
async function much(s) {
  const pic = () => { for (let k = 0; k < 3; k++) P.draw(0); const q = document.createElement("canvas"); q.width = 960; q.height = 540; const g = q.getContext("2d", { willReadFrequently: true }); g.drawImage(view, 0, 0, 960, 540); return g.getImageData(0, 0, 960, 540).data; }, l = P.herds.all.filter((h) => h.show === s), was = l.map((h) => h.herd.animals), a = pic();
  l.forEach((h) => (h.herd.animals = [])); const b = pic(); l.forEach((h, i) => (h.herd.animals = was[i])); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; await rest(); return (100 * n) / (a.length / 4);
}
for (const [km, pace = 1, metres = 1000] of o.at) {
  const t0 = performance.now(); P.walk(false, pace); P.eye.up = 1.7; void P.seek(km * 1000); let there = false; for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  // (by the metres of the road, as the plan has them: the day's kilometres are others, by up to three)
  const metre = () => { const w = P.walker(); return w.mark(w.along); }; P.walk(true, pace); const from = metre(), book = new Map(), base = S.planned.map((p) => ({ p, s: p.s, name: p.scene, size: p.size, cast: p.cast.map(([k, n]) => `${n} ${k}`).join(" + ") })).filter((q) => q.p.worth !== 0.7 && q.s > from + 60 && q.s < from + metres);
  const most = Math.ceil((metres / (1.4 * pace)) * 30 * 1.6) + 900; let k = 0, came = 0;
  for (; k < most && metre() < from + metres; k++) {
    P.step(dt); P.set({ time: P.time() + dt }); if (k % 4 === 0) await rest(); if (o.draws && k % (30 * o.draws) === 0) try { P.draw(0); } catch (e) { if (faults.size < 5) faults.add(`${km} km: ${e?.stack?.split("\n").slice(0, 3).join(" ") ?? e}`); } if (k % 30 === 0 && P.busy() && !P.ready()) await rest(20);
    const t = P.time(), w = P.walker();
    for (const e of S.on) {
      const a = e.play.animals, b = book.get(e.id) ?? (() => { const d = Math.min(...a.map((q) => { const m = q.at(t); return Math.hypot(m.x - w.x, m.z - w.z); })), h = e.play.home, az = Math.abs(turned(Math.atan2(h.x - w.x, h.z - w.z) - w.yaw)), inside = az < w.half && house.sees(w.x, w.z, h.x, h.z); if (inside && d < 150 && k > 60) came++; const n = { put: Math.round(d), sudden: inside && d < 150 && k > 60, e }; book.set(e.id, n); return n; })();
      if (e.begun !== undefined && b.best === undefined && t >= e.begun + e.scene.best) {
        const l = a.map((q) => { const m = q.at(t), d = Math.hypot(m.x - w.x, m.z - w.z); return { m, d, az: turned(Math.atan2(m.x - w.x, m.z - w.z) - w.yaw), h: (high(q) / d) * (1080 / 2 / Math.tan((P.parts.cam.fov * Math.PI) / 360)) }; }), near = l.filter((q) => Math.abs(q.az) < w.half), h = e.play.home;
        b.best = { d: Math.round(Math.hypot(h.x - w.x, h.z - w.z)), az: Math.round((turned(Math.atan2(h.x - w.x, h.z - w.z) - w.yaw) * 180) / Math.PI), n: a.length, inside: near.length, h: Math.round(Math.max(0, ...near.map((q) => q.h))), sees: house.sees(w.x, w.z, h.x, h.z), open: Math.round(100 * house.open(w.x, w.z, h.x, h.z)) };
        if (o.much) b.best.much = await much(e);
        if (shots < o.shots) { shots++; for (let i = 0; i < 3; i++) P.draw(0); await shot(`${km}-${e.scene.name.replace(/ /g, "_")}-${Math.round(e.p.s)}`); }
      }
      b.missed = e.missed;
    }
  }
  P.walk(false); let n = 0, seen = 0; const lines = [];
  for (const q of base) {
    const e = [...book.values()].find((b) => b.e.p === q.p || (b.e.p.seed === q.p.seed && b.e.scene.name === (S.of(q.p)?.name ?? ""))), b = e?.best, ok = b && b.sees && b.inside >= Math.min(2, b.n) && b.h >= o.high && (!o.much || b.much >= o.much); n++; if (ok) seen++; if (e) sum.put++; if (b) sum.begun++;
    const reason = ok ? "SEEN" : !S.of(q.p) ? "nobody plays it" : !e ? (S.placed.has(q.p) ? "placed, not put on" : "no place found") : !b ? (e.missed ? "come to too late" : "not begun") : !b.sees ? "land between" : b.inside < Math.min(2, b.n) ? "out of the picture" : b.h < o.high ? "too small" : "hidden or a speck";
    why[reason] = (why[reason] ?? 0) + 1;
    if (o.every || !ok) lines.push(`   ${reason.padEnd(20)} ${(q.s / 1000).toFixed(2)} km of the road ${q.size} ${q.name}: ${q.cast}${e ? `; put on ${e.put} m off${e.sudden ? " BEFORE OUR EYES" : ""}` : ""}${b ? `; best at ${b.d} m, ${b.az} degrees aside, ${b.h} points high, ${b.inside} of ${b.n} in the picture, ${b.open} % open${o.much ? `, ${b.much.toFixed(2)}% of the picture is they` : ""}` : ""}`);
  }
  sum.planned += n; sum.seen += seen;
  const own = [...book.values()].filter((b) => !base.some((q) => b.e.p === q.p || b.e.p.seed === q.p.seed));
  out.push(`${km} km, ${pace}x, ${metres} m (${k} steps, ${((performance.now() - t0) / 1000).toFixed(0)} s): ${seen} of ${n} planned are seen; ${own.length} more besides (${own.map((b) => `${b.e.scene.name} at ${Math.round(b.e.p.s)} m${b.best ? "" : " not begun"}`).join(", ")}); ${came} appeared before our eyes`, ...lines);
}
out.push(`in all ${sum.seen} of ${sum.planned} seen: ${Object.entries(why).map(([a, b]) => `${b} ${a}`).join(", ")}`);
if (faults.size) out.unshift("DRAWING IT WENT WRONG:", ...faults); ch.port1.close(); return out.join("\n");
