// A question for walk.mjs ask (put by run.mjs, which sets O): what is built along a day, and where: kind, km, how far from the way, how tall, how far it reaches. Jumps from `from` to `to` every `every` km; no walking, no picture.
const o = { from: 0.7, to: 99, every: 1.5, near: 400, ...O }, known = new Map(), out = [];
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
P.walk(false, 1);
for (let km = o.from; km < Math.min(o.to, P.long() / 1000); km += o.every) {
  void P.seek(km * 1000); let there = false; for (let k = 0; k < 40000 && !there; k++) { await rest(5); there = k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250; } if (!there) { out.push(`${km} NOT there`); continue; }
  for (let k = 0, still = 0, n = -1; k < 60 && still < 10; k++) { P.step(1 / 60); await rest(30); still = P.works.all.length === n ? still + 1 : 0; n = P.works.all.length; }
  const h = P.where(); for (const w of P.works.all) { const id = `${w.site.kind} ${w.site.x.toFixed(0)} ${w.site.z.toFixed(0)}`, d = Math.hypot(w.site.x - h.x, w.site.z - h.z), was = known.get(id); if (!was || d < was.d) known.set(id, { d, at: (h.day + w.s - h.along) / 1000, w }); }
}
const by = new Map(); for (const { d, at, w } of known.values()) { const k = w.site.kind; if (!by.has(k)) by.set(k, []); by.get(k).push([at, d, w.tall, w.reach]); }
for (const [k, l] of [...by].sort()) out.push(`${k}: ${l.sort((a, b) => a[0] - b[0]).map(([at, d, t, r]) => `${at.toFixed(2)} (${t?.toFixed(0)} tall, ${r?.toFixed(0)} wide)`).join("; ")}`);
ch.port1.close(); return out.join("\n");
