// Does the storm come by itself at its hour, softly, once a day, and go again? And do animals run from it? (node warm.mjs do tester/squall-day.js) The clock of the day is set by hand (`P.say`); only small time steps are drawn, the rest is stepped.
const q = P.squall, out = [], nap = () => new Promise((r) => setTimeout(r, 15)), long = P.long(), V = P.parts.cam.position;
await P.stand(14000); P.set({ weather: "day" }); q.sized(96); // (its picture is not asked about here)
// (the hour from which it may come: the first at which it does)
let due; for (let m = 0.4 * long; m < 0.9 * long && !due; m += 0.004 * long) { q.stop(); P.say(m); P.draw(1 / 60); if (q.running) due = m; }
if (!due) return "no storm on this day";
out.push(`it comes up at ${P.moment().hour.toFixed(2)} h; its clock ${q.t.toFixed(1)}, shown ${q.shown}`);
const kids = q.group.children.length; let held = 0, first, jump = 0, was = 0, ran = 0, away = 0, all = 0; const from = new Map(), far = [], homes = new Map(); let runs = 0, at = 0;
for (let k = 0; k < 6200 && q.running; k++) { // (it lasts 178 s of its clock since its end was made slower: 5340 frames)
  if (!q["seen"]) { P.draw(1 / 30); held++; await nap(); continue; }
  first ??= q.t; P.set({ time: P.time() + 1 / 30 }); P.step(1 / 30); // (time goes on only when the page draws)
  for (let w = 0; w < 80 && q.t > q["at"][1] && !q["come"] && !q["coming"]?.data; w++) await nap();
  q.step(1 / 30, V, V.y - 4, P.eye.yaw); jump = Math.max(jump, Math.abs(q.shown - was)); was = q.shown;
  if (Math.abs(q.t - 22) < 0.02) for (const h of P.herds.all) if (h.herd.run && !h.of) from.set(h, { ...h.herd.home });
  if (q.t < 53) for (const h of P.herds.all) if (h.herd.run && !h.of) { const p = homes.get(h), n = h.herd.home; if (p) { const dx = n.x - p.x, dz = n.z - p.z, l = Math.hypot(dx, dz); if (l > 20) { runs++; if ((dx * Math.sin(q.goes) + dz * Math.cos(q.goes)) / l < 0.3) at++; } } homes.set(h, { x: n.x, z: n.z }); }
  if (Math.abs(q.t - 60) < 0.02) for (const [h, p] of from) { all++; const dx = h.herd.home.x - p.x, dz = h.herd.home.z - p.z, l = Math.hypot(dx, dz); far.push(Math.round(l)); if (l > 40) { ran++; if ((dx * Math.sin(q.goes) + dz * Math.cos(q.goes)) / l > 0.7) away++; } }
}
out.push(`it waited ${held} frames for its first picture and began at ${first?.toFixed(1)} s; the most its sky comes or goes in a frame: ${jump.toFixed(4)}`);
out.push(`over: running ${q.running}; things of it left in the scene: ${q.group.children.length} (${kids} while it was there)`);
for (let k = 0; k < 5; k++) P.draw(1 / 60); out.push(`the same hour, afterwards: ${q.running ? "IT COMES AGAIN" : "it does not come again"}`);
out.push(`herds that run free near us: ${all}; ran more than 40 m: ${ran}; away from the storm: ${away} (${far.join(", ")} m); runs before the rain: ${runs}, toward the storm or across its way: ${at}; ${q.waited} times without cells in time`); P.say(undefined);
return out.join("\n");
