// How long does a picture take, at six places of the day? For old against new on the owner's laptop, before a version is offered: walk.mjs ask --js=tester/place-time.js --seed=20261226 --patient --w=1637 --h=835, packed for the desk (tools/render-machine/README.md)
// from both commits. (2026-12-26: the owner found a version "a bit slower" that had passed every check, for none asked.) THE CARD'S HEAT COUNTS MORE THAN THE VERSION: the giant forest took 15 ms cool and 46 after five minutes of work. So the two one right after
// the other, and each twice (old, new, old, new); the first after a rest does not count. Places are kilometres of the day, where one comes to by the bar, and the name of the country is told: hold only the same against the same.
// (They were points of the world until 2026-12-27. The road has gone elsewhere since, and going there never came to an end: four runs of the laptop's for nothing. A place that does not open within a minute is said to be so now, and left.)
const KM = [4.6, 8.8, 14.6, 20, 26, 31], out = [], rest = (t = 4) => new Promise((f) => setTimeout(f, t)), gl = P.renderer.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
for (const round of [1, 2]) for (const km of KM) {
  P.set({ weather: "noon" });
  const came = await Promise.race([P.stand(km * 1000).then(() => true), rest(60000).then(() => false)]);
  if (!came) { out.push(`BAD ${round} ${km} km: did not open within a minute`); continue; }
  for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
  P.settle?.();
  const l = []; for (let k = 0; k < 130; k++) { await rest(1); end(); const t = performance.now(); P.onward(1 / 60); P.draw(1 / 60); end(); if (k >= 50) l.push(performance.now() - t); }
  l.sort((a, b) => a - b); const i = P.renderer.info.render; out.push(`${round} ${km} km ${document.getElementById("place").textContent}: middle ${l[40].toFixed(1)} ms, 95 of 100 under ${l[75].toFixed(1)}, ${(i.triangles / 1e6).toFixed(2)} M triangles in ${i.calls}`);
}
return out.join("\n");
