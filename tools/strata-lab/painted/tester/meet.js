// Does anybody walk through the three on a bridge (the owner, 2026-12-27)? walk.mjs ask --js=tester/meet.js --seed=DAY --patient --lite --w=320 --h=180. Before a bridge of the day somebody is sent as the page sends them, 150 m ahead of us, and we begin so far before the bridge
// that they and the three would be in the middle of it at the same time: coming toward them at 1x and 6x, and going the same way, overtaken, at 6x. At every step it is asked how near they come to one of the three. Under 0.7 m, middle to middle, they are in each other (people here are a
// third larger than life). One that never came near says nothing, and is said to (the first version of this check sent them where they never met, and said ok; and people go on only when a picture is drawn, so there is one for each step, quietly).
// A bridge takes a minute or so in software: ONLY has the numbers of the day's bridges to look at; for more, copy this file with others in it and run the copies side by side.
const ONLY = [0], out = [], rest = (t = 0) => new Promise((f) => setTimeout(f, t)), H = P.herds, R = await P.road(), decks = (R.decks ?? []).filter((d) => d.kind !== "stones" && d.to < P.long()).filter((_, i) => ONLY.includes(i)),
  step = async () => { P.step(1 / 30); P.draw(1 / 30); if (P.busy()) await rest(2); };
for (const d of decks) for (const [how, pace, before] of [["toward", 6, 123], ["before", 6, 187], ["toward", 1, 68]]) {
  const mid = (d.from + d.to) / 2; await P.stand(Math.max(50, mid - before - 6 * pace)); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(2);
  P.quiet(true); P.walk(true, pace); H.met = 1e9; for (let k = 0; k < 400 && P.where().day < mid - before; k++) await step();
  const w = H.way, ahead = how === "toward" ? 150 : 150; let l = [], tries = 0;
  for (let seed = 1; seed < 600 && !l.length; seed++) { const n = H.all.length; if (!H.travellers(w, w.along + ahead, seed, false)) { P.step(0); await rest(10); if (tries++ > 60) break; continue; } const q = H.all.slice(n); if (q.length && (q[0].herd.v < 0) === (how === "toward")) l = q; else H.all.length = n; }
  let near = 1e9, at = 0, waited = 0, by = 1e9; const people = l.map((h) => h.herd);
  for (let k = 0; people.length && k < 30 * (pace > 1 ? 45 : 95); k++) {
    await step(); const now = H.way.now, three = H.all.filter((h) => h.site === -9).map((h) => h.herd.animals[0].at(now)), day = P.where().day;
    for (const o of people) { const a = o.animals[0].at(now); if (o.stop !== undefined && a.v < 0.1) waited++; for (const m of three) { const q = Math.hypot(a.x - m.x, a.z - m.z); if (q < near) (near = q), (at = day), (by = Math.abs(day + 9 - mid) - (d.to - d.from) / 2); } }
  }
  P.walk(false); P.quiet(false);
  out.push(`${!people.length || near > 12 ? "BAD " : near < 0.7 ? "BAD " : "ok  "} ${d.kind} ${(d.from / 1000).toFixed(2)} to ${(d.to / 1000).toFixed(2)} km, ${pace}x, ${people.length} ${how === "toward" ? "coming toward them" : "going the same way"}: ${!people.length || near > 12 ? `they never met (${near.toFixed(0)} m at the nearest), so this says nothing` : `never nearer than ${near.toFixed(2)} m, ${by > 0 ? `${by.toFixed(0)} m from the bridge` : "on the bridge"} (we at ${(at / 1000).toFixed(3)} km); they waited for ${(waited / 30 / people.length).toFixed(0)} s each`}`);
}
return out.join("\n") || "BAD  no such bridge on this day";
