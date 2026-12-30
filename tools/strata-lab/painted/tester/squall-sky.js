// Are the storm's clouds in the picture, whatever size its own picture has, right after it is made and seconds later, when its cells come from the worker? (warm.mjs do tester/squall-sky.js; walk.mjs ask --js=... --out=PREFIX on a real card) The sky is drawn with the storm and with the day's own sky
// (`stormy1` 0), toward the storm: they must differ by much. (2026-12-25: with a finer picture than at the start the sky read one that was thrown away, and the film showed rain out of a fair sky.)
const q = P.squall, R = P.renderer, gl = R.getContext(), e = P.parts.cam.position, c = document.getElementById("view"), t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), out = []; let bad = 0; t.width = 96; t.height = 54;
await P.stand(14000); P.set({ weather: "storm" });
const sky = () => { g.drawImage(c, 0, 0, 96, 54); const d = g.getImageData(0, 0, 96, 20).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3; };
for (const px of [1200, 700, 1600]) { q.sized(px); q.begin(P.eye.yaw, P.parts.light.dir, 34); q.whole(e, e.y - 4, P.eye.yaw); const yaw = q.goes + Math.PI;
  for (const when of ["at once", "2.6 s on, with cells from the worker"]) {
    if (when !== "at once") for (let k = 0; k < 78; k++) { for (let w = 0; w < 100 && q.coming && !q.coming.data && q.t > q.at[1] - 0.3; w++) await new Promise((r) => setTimeout(r, 20)); q.step(1 / 30, e, e.y - 4, yaw); }
    P.eye.yaw = yaw; P.draw(0); const there = sky(); /* (only hidden: were it not running, the page would begin another) */ Object.defineProperty(q, "shown", { get: () => 0, configurable: true }); P.draw(0); const day = sky(); delete q.shown; const ok = Math.abs(there - day) > 25; if (!ok) bad++; out.push(`${ok ? "ok  " : "BAD "} ${px} points, ${when} (its clock ${q.t.toFixed(1)}): toward the storm the sky is ${there.toFixed(0)} of 255 bright, without it ${day.toFixed(0)}`);
    if (px === 1600) { P.draw(0); await shot(when === "at once" ? "once" : "later"); } } }
return out.join("\n") + (bad ? "\nBAD" : "");
