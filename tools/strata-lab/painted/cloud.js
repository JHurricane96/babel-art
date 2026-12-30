// Pictures of the sea of cloud under the floating islands, and what it costs (`LANDS=new walk.mjs ask --js=.../cloud.js --seed=20261227 --out=NAME`). Each: metres into the land; how far to turn from the way toward the drop (degrees);
// how far to look down; how high over where one walks (m), how far aside toward the drop; the sun (degrees from where we look, degrees up, and the hour's look if not noon's; none: the hour's own); the cloud's time (s).
const SHOTS = [["down", 1750, 85, -46, 20, 60, [70, 27], 2300], ["down2", 1750, 40, -32, 20, 60, [-60, 27], 300], ["tear", 1750, 60, -30, 60, 120, [70, 27], 5200], ["tear2", 1750, 60, -30, 60, 120, [70, 27], 8600], ["dawn", 1750, 60, -9, 10, 60, [25, 5, "dawn"], 1500], ["dusk", 1750, 60, -9, 10, 60, [25, 6, "dusk"], 1500], ["path", 1750, 62, -13, 0, 10, [60, 27], 300]];
const out = [], rest = (n = 0) => new Promise((f) => setTimeout(f, n)), view = document.getElementById("view"), dev = P.parts.dev(), R = P.renderer, one = new Uint8Array(4), U = dev.last.m.uniforms.sea.value, sea = dev.sea.bind(dev), land = P.countries().find((q) => q.name === "Floating islands");
if (!land) return "no floating islands on this day";
P.herds.on = false; P.herds.clear();
const cost = () => { const t = []; for (let r = 0; r < 5; r++) { const a = performance.now(); for (let k = 0; k < 8; k++) dev.last.run(R, dev.out); R.readRenderTargetPixels(dev.out, 0, 0, 1, 1, one); t.push((performance.now() - a) / 8); } return t.sort((a, b) => a - b)[2]; };
out.push(`the land: ${(land.from / 1000).toFixed(2)} to ${(land.to / 1000).toFixed(2)} km`);
for (const [name, s, turn, pitch, up, on, sun, time] of SHOTS) {
  const at = (land.from + land.to) / 2 - 2500 + s;
  await P.stand(at); while (P.busy()) { P.step(0); await rest(2); }
  dev.sea = (h, k, high, _, at) => sea(h, 1, high, time, at);
  P.step(1 / 300); P.pose(0);
  // (the way's own direction, and on which side of it the ground falls away)
  const o = P.origin(), x = P.eye.x + o.x, z = P.eye.z + o.z, g = P.parts.grids, y0 = P.parts.cam.position.y, C = P.parts.dev().last.m.uniforms.lair.value, low = (a) => Math.min(...[40, 90, 160, 260].map((d) => g.height(x + Math.sin(a) * d, z + Math.cos(a) * d)));
  let az; { await P.stand(at + 30); const o1 = P.origin(), x1 = P.eye.x + o1.x, z1 = P.eye.z + o1.z; az = Math.atan2(x1 - x, z1 - z); await P.stand(at); while (P.busy()) { P.step(0); await rest(2); } }
  const side = low(az + 1.57) <= low(az - 1.57) ? 1 : -1, to = az + (side * 90) / 57.3, yaw = az + (side * turn) / 57.3, X = x + Math.sin(to) * on, Z = z + Math.cos(to) * on;
  if (sun) P.lit({ weather: sun[2] ?? "noon", time: 100, skyAz: 0, sunAz: yaw * 57.3 + sun[0], sunEl: sun[1] });
  const set = () => P.be({ x: X, y: y0 + up, z: Z, yaw, pitch: pitch / 57.3, day: at, going: 0, further: 2.4 });
  for (let k = 0; k < 3; k++) { set(); P.step(1 / 300); while (P.busy()) { P.step(0); await rest(2); } set(); P.draw(3); }
  const a = cost(); U.y = 0; const b = cost(); U.y = 1; set(); P.draw(3);
  const c = document.createElement("canvas"); c.width = view.width; c.height = view.height; c.getContext("2d").drawImage(view, 0, 0); window.pictures[name] = c.toDataURL("image/png").split(",")[1];
  out.push(`${name}: ${(at / 1000).toFixed(2)} km, ${document.getElementById("place").textContent}; the eye ${(y0 + up - U.x).toFixed(0)} m over the cloud, whose middle is ${Math.hypot(C.x - X, 131072 - C.y - Z).toFixed(0)} m off; the last step ${a.toFixed(2)} ms, ${b.toFixed(2)} without`); await rest(1);
}
return out.join("\n");
