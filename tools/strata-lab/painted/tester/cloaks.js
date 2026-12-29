// Are the cloaks there in time where the worker reckons them, on the page and with its own pictures? walk.mjs ask --js=tester/cloaks.js --seed=DAY --patient --w=320 --h=180 (LANDS=new in front for the trial day). At a walk and a run, after a jump, and with a step by hand in between, as a check does.
// How often a picture had none yet; and how far each lies from where it lies when all is reckoned at once is in sums/cloaks.ts.
const out = [], rest = (t = 0) => new Promise((f) => setTimeout(f, t)); let bad = 0;
for (const [km, pace, fps] of [[1, 1, 30], [1, 3, 18], [8.6, 1, 18], [20.2, 6, 30]]) {
  await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(2);
  P.quiet(true); P.walk(true, pace); let late = 0, n = 0, least = 9; const l = [];
  for (let k = 0; k < 120; k++) { const t = performance.now(); k === 60 ? P.step(1 / fps) : P.onward(1 / fps); l.push(performance.now() - t); P.draw(1 / fps); if (k > 2 && Math.abs(k - 60) > 2) for (const a of P.cloaks()) (n++, (least = Math.min(least, a)), a < -1e-4 && late++); await rest(Math.max(4, 1000 / fps - (performance.now() - t))); }
  P.walk(false); P.quiet(false); l.sort((a, b) => a - b); const wrong = !n || Number.isNaN(least) || late > 0.02 * n; bad += wrong;
  out.push(`${wrong ? "NO  " : "ok  "}${km} km at ${pace}x, ${fps} pictures a second: ${late} of ${n} not there in time, the least ahead ${(1000 * least).toFixed(0)} ms; a step ${l[60].toFixed(1)} ms in the middle, ${l[118].toFixed(1)} the longest but one`);
}
return out.join("\n") + (bad ? "\nsomething is wrong" : "");
