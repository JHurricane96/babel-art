// Pictures of the sea of cloud, and what it costs (`walk.mjs ask --js=.../cloud.js --out=NAME`; with LANDS=new on the trial day). At these places: km of the day, how far to turn from the way (degrees, right), how far to look
// down, how high over the way (which goes some 265 m over the cloud: the islands need not be there), how far beside it in that direction (m), the sun (degrees from where we look, degrees up), the cloud's time (s).
const SHOTS = [["path", 34.6, -65, -16, 2, 8, [-70, 27], 300], ["down", 34.9, -80, -42, 4, 40, [-70, 27], 300], ["end", 35.45, 5, -12, 4, 0, [70, 27], 700], ["above", 35.9, 20, -35, 60, 0, [70, 27], 700], ["far", 35.9, -60, -6, 20, 0, [-50, 20], 1100], ["against", 35.6, -40, -10, 4, 0, [15, 12], 1500]];
const out = [], rest = (n = 0) => new Promise((f) => setTimeout(f, n)), view = document.getElementById("view"), dev = P.parts.dev(), R = P.renderer, one = new Uint8Array(4), U = dev.last.m.uniforms.sea.value, sea = dev.sea.bind(dev);
P.herds.on = false; P.herds.clear();
const cost = () => { const t = []; for (let r = 0; r < 5; r++) { const a = performance.now(); for (let k = 0; k < 8; k++) dev.last.run(R, dev.out); R.readRenderTargetPixels(dev.out, 0, 0, 1, 1, one); t.push((performance.now() - a) / 8); } return t.sort((a, b) => a - b)[2]; };
for (const [name, km, turn, pitch, up, on, sun, time] of SHOTS) {
  await P.stand(km * 1000); while (P.busy()) { P.step(0); await rest(2); }
  dev.sea = (h, k, high, _, at) => sea(h, k, high, time, at);
  const o = P.origin(), x = P.eye.x + o.x, z = P.eye.z + o.z, g = P.parts.grids.height(x, z), yaw = P.eye.yaw + turn / 57.3, X = x + Math.sin(yaw) * on, Z = z + Math.cos(yaw) * on, low = [-90, 90].map((a) => Math.min(...[60, 120, 200, 300, 450].map((d) => P.parts.grids.height(x + Math.sin(P.eye.yaw + a / 57.3) * d, z + Math.cos(P.eye.yaw + a / 57.3) * d))) - g);
  P.lit({ weather: "noon", time: 100, skyAz: 0, sunAz: yaw * 57.3 + sun[0], sunEl: sun[1] });
  const way = dev.last.m.uniforms.sea.value.x + 265, set = () => P.be({ x: X, y: way + up, z: Z, yaw, pitch: pitch / 57.3, day: km * 1000, going: 0, further: 2.4 });
  for (let k = 0; k < 3; k++) { set(); P.step(1 / 300); while (P.busy()) { P.step(0); await rest(2); } set(); P.draw(3); }
  const k = U.y, a = cost(); U.y = 0; const b = cost(); U.y = k; set(); P.draw(3);
  const c = document.createElement("canvas"); c.width = view.width; c.height = view.height; c.getContext("2d").drawImage(view, 0, 0); window.pictures[name] = c.toDataURL("image/png").split(",")[1];
  out.push(`${name}: ${document.getElementById("place").textContent}, ground ${g.toFixed(0)} m, to the left ${low[0].toFixed(0)}, to the right ${low[1].toFixed(0)}; cloud at ${U.x.toFixed(0)} m, ${k.toFixed(2)} of it; the last step ${a.toFixed(2)} ms, ${b.toFixed(2)} without`); await rest(1);
}
return out.join("\n");
