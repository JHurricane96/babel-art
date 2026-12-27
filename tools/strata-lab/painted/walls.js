// Pictures of far walls in a low sun, where stripes, combs and steps in the light show first (`LANDS=new walk.mjs ask --js=.../walls.js --seed=20261227 --out=NAME`), and what a frame takes.
// Each: its name; metres along the way; how far the sun stands from where we look, and how high (degrees); how high over where one walks (m). We look across to the side on which the land falls away.
const SHOTS = [["canyon", 34100, -105, 9, 14], ["canyon2", 34300, 125, 7, 14], ["islands", 9300, 115, 10, 60], ["cliffs", 20000, 105, 10, 40]];
const out = [], rest = (n = 0) => new Promise((f) => setTimeout(f, n)), view = document.getElementById("view"), one = new Uint8Array(4);
P.herds.on = false; P.herds.clear();
for (const [name, at, from, el, up] of SHOTS) {
  const stand = async (m) => { await P.stand(m); while (P.busy()) { P.step(0); await rest(2); } P.step(1 / 300); P.pose(0); const o = P.origin(); return [P.eye.x + o.x, P.eye.z + o.z]; };
  const [x1, z1] = await stand(at + 30), [x, z] = await stand(at), az = Math.atan2(x1 - x, z1 - z), y = P.parts.cam.position.y + up;
  const low = (a) => Math.min(...[40, 90, 160, 260].map((d) => P.parts.grids.height(x + Math.sin(a) * d, z + Math.cos(a) * d))), yaw = az + ((low(az + 1.57) <= low(az - 1.57) ? 1 : -1) * 75) / 57.3;
  P.lit({ weather: "dusk", time: 100, skyAz: 0, sunAz: yaw * 57.3 + from, sunEl: el });
  const set = () => P.be({ x, y, z, yaw, pitch: -0.07, day: at, going: 0, further: 2.4 });
  for (let k = 0; k < 3; k++) { set(); P.step(1 / 300); while (P.busy()) { P.step(0); await rest(2); } P.settle?.(); set(); P.draw(3); }
  const c = document.createElement("canvas"); c.width = view.width; c.height = view.height; c.getContext("2d").drawImage(view, 0, 0); window.pictures[name] = c.toDataURL("image/png").split(",")[1];
  const ms = []; for (let r = 0; r < 9; r++) { const b = performance.now(); set(); P.draw(3); P.renderer.readRenderTargetPixels(P.parts.dev().out, 0, 0, 1, 1, one); ms.push(performance.now() - b); }
  out.push(`${name}: ${(at / 1000).toFixed(2)} km, the sun ${from} degrees from the view and ${el} up; ${ms.sort((a, b) => a - b)[4].toFixed(1)} ms a frame`);
}
return out.join("\n");
