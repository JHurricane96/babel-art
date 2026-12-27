// How the camera goes over from one shot into the next: a small picture every so often along a stretch of the walk (walk.mjs ask --js=... --w=400 --h=226 --out=PREFIX; put `const FROM = 12350, PACE = 3, SECS = 80, EVERY = 1;` before it). The clock runs as on the page.
const out = [], rest = () => new Promise((r) => setTimeout(r, 4)); let was;
await P.stand(FROM); P.walk(true, PACE);
for (let k = 0; k < SECS * 30; k++) {
  P.set({ time: P.time() + 1 / 30 }); P.step(1 / 30); if (k % 10 === 0) await rest(); while (P.busy()) { P.step(0); await rest(); }
  const e = P.escort, now = e.shot?.kind ?? (Math.abs(e.right) > 5 ? "beside a bridge" : "behind"); if (now !== was) out.push(`${(k / 30).toFixed(0)} s ${(was = now)}`);
  if (k % (30 * EVERY) === 0) { for (let q = 0; q < 3; q++) P.draw(1 / 30); await shot(String(Math.round(k / 30)).padStart(3, "0")); }
}
return out.join(", ");
