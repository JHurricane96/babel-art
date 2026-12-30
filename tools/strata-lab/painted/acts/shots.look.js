// Each kind of shot the camera takes by itself on the walk (shots.ts), once, at a place where the land offers it: LANDS=new walk.mjs ask --js=acts/shots.look.js --seed=20261227 --out=PREFIX. A place: [kind, metres of the day a little before it]. `ONLY`: some of them.
const L = [["ledge", 12600], ["brow", 5360], ["wall", 8720], ["side", 6100], ["close", 5080], ["high", 14190]].filter(([k]) => typeof ONLY === "undefined" || ONLY.includes(k)), out = [], rest = () => new Promise((r) => setTimeout(r, 4));
for (const [kind, m] of L) {
  await P.stand(m); P.walk(true, 1); const e = P.escort; let k = 0, t = 0;
  for (; k < 2400 && t < 400; k++) {
    if (e.shot?.kind === kind) t++; else { e.quiet = 99; e.last = ""; e.nth = { side: 0, close: 1, high: 2 }[kind] ?? e.nth; if (e.shot && k % 60 === 59) e.shot = undefined; }
    // (time goes on only when the page draws: without this they are where they were, and not yet faded in)
    P.set({ time: P.time() + 1 / 30 }); P.step(1 / 30); if (k % 15 === 0) await rest(); while (P.busy()) { P.step(0); await rest(); }
    if (t === 210 && e.shot?.kind === kind) { for (let q = 0; q < 6; q++) P.draw(1 / 30); await shot(kind + "-1"); t++; }
  }
  for (let q = 0; q < 10; q++) P.draw(1 / 30);
  await shot(kind + "-2"); P.walk(false); out.push(`${kind}: ${e.shot?.kind ?? "NOT FOUND"} after ${(k / 30).toFixed(0)} s at ${(P.where().along / 1000).toFixed(2)} km, on ${e.on.toFixed(1)}, right ${e.right.toFixed(1)}, up ${e.up.toFixed(1)}`);
}
return out.join("\n");
