// Does anybody walk through the three on a bridge, or wherever else the way is narrow (the owner, 2026-12-27)? walk.mjs ask --js=tester/meet.js --seed=DAY --patient --w=320 --h=180. Before every bridge of the day people are sent toward the three, and people before them
// who go the same way, so that they would meet on it, at 1x and at 6x; and at every step it is asked how near anybody comes to one of the three. Under 0.7 m, middle to middle, they are in each other (people here are a third larger than life). Nothing is drawn. A bridge takes a minute or so in software: for
// more than two, copy this file with other numbers in ONLY, and run the copies side by side.
const out = [], rest = (t = 0) => new Promise((f) => setTimeout(f, t)), H = P.herds, R = await P.road(), /* which of the day's: a list of their numbers, or all */ ONLY = [], decks = (R.decks ?? []).filter((d) => d.kind !== "stones" && d.to < P.long()).filter((_, i) => !ONLY.length || ONLY.includes(i));
for (const d of decks) for (const [pace, before] of [[1, 45], [6, 210]]) for (const how of ["toward", "before"]) {
  await P.stand(Math.max(200, d.from - before - 60)); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(2);
  P.walk(true, pace); for (let k = 0; k < 90; k++) { P.step(1 / 30); if (P.busy()) await rest(2); }
  // (put there as the herds do it, but to where they would meet in the middle of it)
  const w = H.way, mid = w.along + (d.from + d.to) / 2 - P.where().day, V = 1.35 * pace, t = Math.max(4, (mid - w.along - 9) / V); let sent = 0;
  for (let seed = 1; seed < 400 && sent < 2; seed++) { const n = H.all.length; const s = how === "toward" ? mid + 1.4 * t : mid - 1.4 * t; if (how === "before" && s < w.along + 24) break;
    if (!H.travellers(w, s, seed, false)) { P.step(1 / 30); await rest(20); continue; } const l = H.all.slice(n); if (l.length && (l[0].herd.v < 0) === (how === "toward")) sent++; else H.all.length = n; }
  let near = 1e9, at = 0, waited = 0, met = 0; const from = P.where().day, end = d.to + 30;
  for (let k = 0; k < 30 * 130 && P.where().day < end; k++) {
    P.step(1 / 30); if (P.busy()) await rest(2);
    const now = H.way.now, three = H.all.filter((h) => h.site === -9).map((h) => h.herd.animals[0].at(now)), others = H.all.filter((h) => h.site === -2 && h.until === undefined);
    for (const o of others) { const a = o.herd.animals[0].at(now); if (o.herd.stop !== undefined && a.v < 0.05) waited++; for (const m of three) { const q = Math.hypot(a.x - m.x, a.z - m.z); if (q < 12) met++; if (q < near) (near = q), (at = P.where().day); } }
  }
  P.walk(false);
  out.push(`${!sent ? "--  " : near < 0.7 ? "BAD " : "ok  "} ${d.kind} ${(d.from / 1000).toFixed(2)} to ${(d.to / 1000).toFixed(2)} km, ${pace}x, ${sent} parties ${how === "toward" ? "coming toward them" : "going before them"}: ${sent ? `never nearer than ${near.toFixed(2)} m (we at ${(at / 1000).toFixed(3)} km); somebody waits for ${(waited / 30).toFixed(0)} s, all told` : "nobody could be sent"}`);
}
return out.join("\n") || "no bridges on this day";
