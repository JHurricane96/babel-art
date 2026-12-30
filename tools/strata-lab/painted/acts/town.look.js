// The town in the canyon's wall from nine places (walk.mjs ask --js=acts/town.look.js --out=PREFIX, LANDS=new): metres from its middle, metres to the side of the way, metres over the street; where from, and what one looks at.
const VIEWS = [[-122, 2, 6, -60, -6, 8], [-86, 1.5, 6, -30, -5, 6], [-34, 2.5, 5.5, 25, -9, 6], [2, 4.5, 5, 16, -32, 9], [80, 1.5, 6, 10, -9, 8], [12, 55, 16, 0, -16, 5], [-30, 230, 40, 0, -10, 6], [28, -1, 3, 42, -22, 14], [40, 3, 7, 75, 55, -60]];
const S = 2950, L = "Great canyon", out = [], rest = () => new Promise((r) => setTimeout(r, 4)), sheet = document.createElement("canvas"), g = sheet.getContext("2d"); sheet.width = 1920; sheet.height = 1080;
// (the metre of the day that lies nearest to the town's beginning)
await P.stand(42800); const goal = P.place(L, S - 78, 0); if (!goal) return "no canyon on this day"; const near = () => { const w = P.where(); let b = 1e9, m = 0; for (let q = -400; q < 400; q += 4) { const o = P.way(Math.max(0, w.along + q)), d = Math.hypot(o.x - goal.x, o.z - goal.z); if (d < b) (b = d), (m = q); } return m; }, by = near(); out.push(`the town begins ${by} m from 42.80 km`);
await P.stand(42800 + by); while (P.busy()) P.step(0), await rest(); P.walk(true, 1); for (let k = 0; k < 150; k++) { P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); if (k % 20 === 0) await rest(); while (P.busy()) P.step(0), await rest(); } P.walk(false);
const floor = P.place(L, S, 0).y, at = ([s, d, h]) => { const o = P.place(L, S + s, d); return { x: o.x, z: o.z, y: floor + h }; };
for (const [i, v] of VIEWS.entries()) {
  const a = at(v.slice(0, 3)), b = at(v.slice(3)); P.step(1 / 30); P.be({ ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), further: 2.4, going: 0 });
  for (let k = 0; k < 14; k++) { P.draw(1 / 30); await rest(); while (P.busy()) { P.step(0); P.be({ ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), further: 2.4, going: 0 }); await rest(); } }
  g.drawImage(document.getElementById("view"), (i % 3) * 640, Math.floor(i / 3) * 360, 640, 360);
}
window.pictures.town = sheet.toDataURL("image/jpeg", 0.92).split(",")[1]; out.push(`hour ${P.moment().hour.toFixed(1)}, floor ${floor.toFixed(1)}, ends at ${(P.day() / 1000).toFixed(2)} km`); return out.join("\n");
