// How long does a picture take, at six places of the day? For old against new on the owner's laptop, before a version is offered: walk.mjs ask --js=tester/place-time.js --seed=20261225 --patient --w=1637 --h=835, packed for the desk (tools/render-machine/README.md)
// from both commits. (2026-12-26: the owner found a version "a bit slower" that had passed every check, for none asked.) THE CARD'S HEAT COUNTS MORE THAN THE VERSION: the giant forest took 15 ms cool and 46 after five minutes of work. So the two one right after
// the other, and each twice (old, new, old, new); the first after a rest does not count. Places are of the world, so that both versions stand at the same ones: name, metre of the day, x, z, which way one looks.
const WANT = [["4.6 Rice terraces",4600,27218.00580562762,42188.7720119293,3.033172889140573],["8.8 Fire land",8800,27783.235346367346,38170.002343401145,1.9662487544024583],["14.6 Sand dunes",14600,28528.747609121274,32810.627390878726,2.356194490192345],["20 Red rock towers",20000,28199.228999642415,28483.11099976161,-2.176204347468816],["32.06 Giant forest",32060.000000000004,26254.18498441717,22367.62751558283,2.356194490192345],["38 High peaks",38000,30363.939374917813,18539.375,1.5707963267948966]], out = [], rest = (t = 4) => new Promise((f) => setTimeout(f, t)), gl = P.renderer.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
for (const round of [1, 2]) for (const [name, at, x, z, az] of WANT) {
  P.set({ weather: "noon" });
  await P.go({ at, x, z, az, biome: P.parts.grids.kind(x, z), staged: false });
  for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
  P.eye.yaw = az; P.settle?.();
  const l = []; for (let k = 0; k < 130; k++) { await rest(1); end(); const t = performance.now(); P.step(1 / 60); P.draw(1 / 60); end(); if (k >= 50) l.push(performance.now() - t); }
  l.sort((a, b) => a - b); const i = P.renderer.info.render; out.push(`${round} ${name}: middle ${l[40].toFixed(1)} ms, 95 of 100 under ${l[75].toFixed(1)}, ${(i.triangles / 1e6).toFixed(2)} M triangles in ${i.calls}`);
}
return out.join("\n");
