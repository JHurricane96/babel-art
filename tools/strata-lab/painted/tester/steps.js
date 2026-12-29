// What does the walk itself cost, beside the drawing? place-time.js stands still, and cannot see what is worked out only while one goes on: walk.mjs ask --js=tester/steps.js --seed=DAY --patient --w=320 --h=180, old against new, one after the other on the same machine.
// (2026-12-27: the search for viewpoints made one picture in ten longer by half for ten seconds after every jump. A picture is drawn for every step, though quietly: without that the cloaks of the three catch up half a second of cloth at once, now and then, and one takes 200 ms of the
// test's own making for a jerk.) Hold the longest and the 99 of 100 against the other version's; and steps over 20 ms that come at even distances have one cause.
const out = [], rest = (t = 0) => new Promise((f) => setTimeout(f, t));
for (const [km, pace] of [[8.6, 6], [20.2, 6]]) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(2);
  P.quiet(true); P.walk(true, pace); const l = [], g = [], from = P.where().day, far = [];
  for (let k = 0; k < 900; k++) { const t = performance.now(); P.onward(1 / 30); const u = performance.now(); P.draw(1 / 30); const v = performance.now(); l.push(u - t); g.push(v - u); if (u - t > 20) far.push(`${k}: ${(u - t).toFixed(0)}`); if (P.busy()) await rest(3); else await rest(0); }
  P.walk(false); P.quiet(false);
  const say = (a) => { const s = a.slice(30).sort((a, b) => a - b), n = s.length; return `${(s.reduce((a, b) => a + b) / n).toFixed(2)} ms on the whole, middle ${s[n >> 1].toFixed(2)}, 99 of 100 under ${s[Math.floor(n * 0.99)].toFixed(1)}, longest ${s[n - 1].toFixed(1)}`; };
  out.push(`${km} km at ${pace}x, ${(P.where().day - from).toFixed(0)} m: a step ${say(l)}; the rest of a picture ${say(g)}; steps over 20 ms: ${far.join(", ") || "none"}`);
}
return out.join("\n");
