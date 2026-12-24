// A question for walk.mjs ask (put by run.mjs, which sets O): one animal of a herd from near by, its sharp shadow drawn as it is and with one thing at a time changed: where does the gap between feet and shadow come from?
const o = { km: 10.45, kind: "gazelle", far: 9, lead: 4, ways: ["as it is", "no normal bias", "no bias at all", "square of 30 m"], ...O };
const c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), L = P.parts.light, s = L.sun.shadow;
await go(o.km); P.walk(true, 1);
for (let k = 0; k < o.lead * 30; k++) { P.quiet(true); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (k % 3 === 0 || P.busy()) await rest(); }
P.walk(false); P.draw(0); P.calm(true);
const herds = P.herds.all.filter((h) => h.kind.includes(o.kind) && h.band.g.instanceCount), dry = (h, i) => { const v = h.band.g.getAttribute("s0").array; return [v[i * 4], -v[i * 4 + 2]]; };
const all = herds.flatMap((h) => Array.from({ length: h.band.g.instanceCount }, (_, i) => dry(h, i))).sort((a, b) => Math.hypot(a[0] - P.eye.x, a[1] - P.eye.z) - Math.hypot(b[0] - P.eye.x, b[1] - P.eye.z));
const [x, z] = all[Math.min(o.nth ?? 0, all.length - 1)], az = Math.atan2(x - P.eye.x, z - P.eye.z), sheet = document.createElement("canvas"), g = sheet.getContext("2d");
P.eye.x = x - Math.sin(az) * o.far; P.eye.z = z - Math.cos(az) * o.far; sheet.width = c.width * 2; sheet.height = c.height * Math.ceil(o.ways.length / 2);
P.parts.cam.position.y = -1e4; // (or it would stay as high as it was)
const was = [s.bias, s.normalBias], out = [`bias ${was}; light ${JSON.stringify(P.parts.light.dir)}; near ${L.near}`];
for (const [i, w] of o.ways.entries()) {
  if (w === "square of 30 m") P.sharp(30);
  const set = () => { if (w === "no normal bias") s.normalBias = 0; if (w === "no bias at all") s.normalBias = s.bias = 0; };
  for (let k = 0; k < 4; k++) (P.eye.yaw = az), (P.eye.pitch = -0.2), set(), P.draw(0);
  const X = (i % 2) * c.width, Y = Math.floor(i / 2) * c.height; g.drawImage(c, X, Y); g.font = "16px sans-serif"; g.fillStyle = "#000"; g.fillText(w, X + 6, Y + 18); [s.bias, s.normalBias] = was; if (w === "square of 30 m") P.sharp();
}
window.pictures.feet = sheet.toDataURL("image/jpeg", 0.9).split(",")[1];
return out.join("\n");
