// A question for walk.mjs ask (put by run.mjs, which sets O): is what is played beside the way (wild/stage.ts) caught? Walked as it is walked, everything on, from a little before each place; and of every scene whose place lies on the stretch: did it begin, was its best moment in the picture, how large, and how much of
// the rest of it.
// at: [[km, pace, seconds], ...]: from there, so long; or before: { names, metres, pace, secs }: so far before each great one of these names (`road`: km of the road, as the day's file has them, not of the day's walk). `scene`: a name, put by hand 170 m on from each place, if the day has none there (the stage does it by itself without `&scenes=`).
// Told of each: at which second of the page's clock and where it began, how far off it was at its best, how far to the side of the picture's middle (1: at its edge), how high the largest of those who take part stands in it (% of its height), how many of them are in it (within its edges, and no land before them), and for which part of its length
// the middle of it was in the picture. BAD: not in the picture at its best, or smaller than `least` (4%), or hidden: less than `much` (0.15%) of the picture is they, then or three seconds later. NOT: it lay there and never began (at 30x none does). POP: one of them came or went in view, nearer than 250 m.
// why: 1 has the stage tell of each place it looked for how it went (`Stage.why`).
// shots: pictures at its best moment and `more` seconds after it began.
const o = { at: [], least: 4, much: 0.15, wait: 110, shots: 1, more: [], w: 640, h: 360, name: "caught", slow: 1, ...O }, out = [], pics = [], c = document.getElementById("view"), st = P.herds.stage, cam = P.parts.cam;
const ch = new MessageChannel(), calls = []; ch.port1.onmessage = () => calls.shift()?.(); const rest = async (n = 0) => { const t = performance.now(); do await new Promise((f) => { calls.push(f); ch.port2.postMessage(0); }); while (performance.now() - t < n); };
// (slow: as in `placed.js`, the stage gets so many times less of each picture to look for places and go through them)
const much0 = st.much; if (o.slow !== 1) st.much = () => (much0?.() ?? 5) / o.slow;
const g = P.parts.grids, v3 = cam.position.clone();
// where in the picture a place is, and whether the land lets one see it
const seen = (x, y, z) => { const p = v3.clone().set(x - P.origin().x, y, P.origin().z - z), d = p.distanceTo(cam.position), q = p.clone().project(cam), me = P.where(); if (q.z > 1) return { in: false, u: 9, d }; let clear = true; for (let k = 1; k < 16 && clear; k++) if (g.height(me.x + ((x - me.x) * k) / 16, me.z + ((z - me.z) * k) / 16) > cam.position.y + ((y - cam.position.y) * k) / 16) clear = false; return { in: Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && clear, u: q.x, d }; };
const tall = (a, m) => (1.35 * a.size) / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.max(1, m)) * 100;
// (so far before each great one of these names, as the day has them)
if (o.before) { o.road = 1; const { names, metres = 270, pace = 6, secs = 45, most = 7 } = o.before; o.at = [...st.planned].filter((p) => names.includes(p.scene)).map((p) => st.asDay?.get(p)?.s ?? st.first?.get(p)?.p.s ?? p.s).sort((a, b) => a - b).slice(0, most).map((s) => [Math.max(20, s - metres) / 1000, pace, secs]); }
for (const [from, pace = 1, secs = 90] of o.at) {
  let km = o.road ? (await P.dayAt(from * 1000)) / 1000 : from, there = false; P.walk(false, pace);
  // (metres of the road and of the day's walk are not the same: once there, one sees by how much)
  for (let n = 0; n < (o.road ? 3 : 1); n++) {
    const t0 = performance.now(); there = false; void P.seek(km * 1000); for (let k = 0; performance.now() - t0 < o.wait * 1000; k++) { await rest(5); if (k > 4 && P.ready() && P.aim() === undefined && Math.abs(P.where().day - km * 1000) < 250) { there = true; break; } }
    const by = from - P.mark() / 1000; if (!there || Math.abs(by) < 0.05) break; if (o.road && n < 2) km += 0.5 * by;
  }
  if (!there) { out.push(`${km} km: NOT there`); continue; }
  // (whoever stands there is made and put there before we set out: the page's clock goes faster here than its workers)
  for (let k = 0; k < 400 && (P.busy() || k < 40); k++) (P.step(1e-3), await rest(10));
  if (o.scene) { const w = P.walker(), p = st.find(o.scene, w.along + 170, w); if (p) st.plan([p], true); }
  P.walk(true, pace); const all = new Map(), t1 = P.time(), pops = [], whys = [st.why]; let why = st.why; const tells = st.tells; st.tells = (s) => { whys.push(`${(P.mark() / 1000).toFixed(3)} km: ${s}`); tells?.(s); }; let was = new Set();
  for (let k = 0; k < 30 * secs; k++) {
    P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 5 === 0) await rest(); if (k % 6) continue; P.pose(0.2); const t = P.time(), now = new Set(); if (st.why !== why && !st.search) (why = st.why), whys.push(why);
    for (const s of st.on) {
      const q = all.get(s.id) ?? { s, n: 0, in: 0, at: undefined }; all.set(s.id, q); now.add(s);
      if (k > 60 && !was.has(s)) { const e = seen(s.p.x, g.height(s.p.x, s.p.z) + 1, s.p.z); if (e.in && e.d < 250) pops.push(`${s.id} came ${e.d.toFixed(0)} m off in view${P.herds.all.find((h) => h.show === s)?.soft ? ", softly" : ""}`); }
      if (s.begun === undefined) continue;
      if (q.day === undefined) q.day = P.where().day; const h = s.play.about?.() ?? s.play.home, mid = seen(h.x, g.height(h.x, h.z) + 1.2, h.z), done = s.play.done(t); if (done < 1) (q.n++, (q.in += mid.in ? 1 : 0));
      const best = s.begun + s.scene.best, each = () => s.play.animals.map((a) => { const m = a.at(t), e = seen(m.x, (m.y ?? g.height(m.x, m.z)) + 0.8 * a.size, m.z); return { ...e, tall: tall(a, e.d) }; });
      if (!q.at && t >= best) { const l = each(), i = l.filter((e) => e.in); q.at = { mid, many: i.length, of: l.length, tall: Math.max(0, ...i.map((e) => e.tall)), km: P.where().day, road: (() => { const w = P.walker(); let d = 1e9; for (let q = Math.max(0, w.along - 60); q < Math.min(w.long, w.along + 130); q += 2) { const [a, b] = w.at(q); d = Math.min(d, Math.hypot(a - h.x, b - h.z)); } return d; })(), much: await much(s) }; if (o.shots) await shoot(`${s.id} ${pace}x, its best, ${mid.d.toFixed(0)} m off`); }
      if (q.at && q.at.then === undefined && t >= best + 3) q.at.then = await much(s);
      for (const m of o.more) if (t - s.begun >= m && !(q.more ??= new Set()).has(m)) { q.more.add(m); await shoot(`${s.id} ${pace}x, ${m} s after it began, ${mid.d.toFixed(0)} m off`); }
    }
    for (const s of was) if (!now.has(s)) { const h = s.play.home, e = seen(h.x, g.height(h.x, h.z) + 1, h.z); if (e.in && e.d < 250) pops.push(`${s.id} went ${e.d.toFixed(0)} m off in view`); }
    was = now;
  }
  P.walk(false); st.tells = tells; for (const s of all.keys()) { const n = all.get(s).s.note; if (n) whys.push(`${s}: ${n}${st.said?.get(st.on.find((q) => q.id === s)?.p) ?? ""}`); }
  out.push(`${km} km, ${pace}x, ${secs} s, to ${(P.where().day / 1000).toFixed(3)} km: ${all.size} on${pops.map((p) => "\n    POP " + p).join("")}${o.why ? whys.map((p) => "\n    why: " + p).join("") : ""}`);
  for (const [id, q] of all) out.push(q.n ? (q.at ? `    ${q.at.mid.in && q.at.tall >= o.least && Math.min(q.at.much, q.at.then ?? 9) >= o.much ? "ok " : "BAD"} ${id} begun at ${(q.day / 1000).toFixed(3)} km; at its best (${(q.at.km / 1000).toFixed(3)} km) ${q.at.mid.d.toFixed(0)} m off (${q.at.road.toFixed(0)} m from the road${q.s.p.off === undefined ? "" : `, ${q.s.p.off.toFixed(0)} when it was gone through`}), ${q.at.mid.in ? "in the picture" : "NOT in the picture"} at ${q.at.mid.u.toFixed(2)}, ${q.at.many} of ${q.at.of} in it, the largest ${q.at.tall.toFixed(1)}% high, ${q.at.much.toFixed(2)}% of the picture is them${q.at.then === undefined ? "" : `, ${q.at.then.toFixed(2)}% three seconds later`}; its middle in the picture for ${((100 * q.in) / q.n).toFixed(0)}% of it` : `    ... ${id} begun, and not yet at its best`) : `    NOT ${id} ${q.s.missed ? "(too late for it)" : `(${(Math.hypot(q.s.p.x - P.where().x, q.s.p.z - P.where().z)).toFixed(0)} m off at the end)`}`);
}
// how much of the picture (% of it) is different without them: what stands before them, or is as dark as they are, hides them, however large they are
async function much(s) {
  const pic = () => { for (let k = 0; k < 3; k++) P.draw(0); const q = document.createElement("canvas"); q.width = 960; q.height = 540; const g = q.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, 960, 540); return g.getImageData(0, 0, 960, 540).data; }, l = P.herds.all.filter((h) => h.show === s), was = l.map((h) => h.herd.animals), a = pic();
  l.forEach((h) => (h.herd.animals = [])); const b = pic(); l.forEach((h, i) => (h.herd.animals = was[i])); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; await rest(); return (100 * n) / (a.length / 4);
}
async function shoot(text) { for (let k = 0; k < 3; k++) P.draw(0); const q = document.createElement("canvas"); q.width = o.w; q.height = o.h; q.getContext("2d").drawImage(c, 0, 0, o.w, o.h); pics.push([text, q]); await rest(); }
st.much = much0; ch.port1.close();
if (pics.length) { const N = Math.min(3, pics.length), H = Math.ceil(pics.length / N), s = document.createElement("canvas"); s.width = N * o.w; s.height = H * (o.h + 20); const k = s.getContext("2d"); k.fillStyle = "#fff"; k.fillRect(0, 0, s.width, s.height); k.fillStyle = "#000"; k.font = "14px sans-serif"; pics.forEach(([t, q], i) => { const x = (i % N) * o.w, y = Math.floor(i / N) * (o.h + 20); k.drawImage(q, x, y + 20); k.fillText(t, x + 4, y + 15); }); pictures[o.name] = s.toDataURL("image/jpeg", 0.88).split(",")[1]; }
return out.join("\n");
