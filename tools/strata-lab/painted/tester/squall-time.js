// What does the storm cost? (walk.mjs ask --js=tester/squall-time.js, on a real card) Each frame is ended (one point read back) and timed: without it, as its clouds come, in the rain; and the frames in which new cells arrive by themselves. At its clock's own pace, while we walk.
const q = P.squall, gl = P.renderer.getContext(), px = new Uint8Array(4), V = P.parts.cam.position, out = [];
await P.stand(14000); P.walk(true, 1);
const run = async (name, from, n = 240) => {
  P.set({ weather: from === undefined ? "noon" : "storm" });
  if (from !== undefined) q.begin(P.eye.yaw, P.parts.light.dir, from), q.whole(V, V.y - 4, P.eye.yaw);
  for (let k = 0; k < 40; k++) { P.step(1 / 60); P.draw(1 / 60); await new Promise((r) => setTimeout(r, 0)); }
  const all = [], put = []; for (let k = 0; k < n; k++) { await new Promise((r) => setTimeout(r, 2)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = q["coming"], b = c?.put ?? 0, t = performance.now(); P.step(1 / 60); P.draw(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t; all.push(ms); if (q["coming"] === c && (c?.put ?? 0) > b) put.push(ms); }
  const s = (l) => { const a = [...l].sort((x, y) => x - y), p = (k) => (a[Math.min(a.length - 1, Math.floor(k * a.length))] ?? 0).toFixed(1); return `middle ${p(0.5)} ms, 95 of 100 under ${p(0.95)}, longest ${p(1)}`; };
  out.push(`${name}: ${s(all)}${put.length ? `; in the ${put.length} frames that take in cells: ${s(put)}` : ""}`);
};
for (const px1 of [0, 1200, 2000]) { if (px1) q.sized(px1); if (!px1) await run("without"); else { await run(`${px1} points, clouds coming`, 6); await run(`${px1} points, in the rain`, 72); } }
await run("without, once more"); out.push(`a filling in the worker ${(q.took.reduce((a, b) => a + b, 0) / Math.max(1, q.took.length)).toFixed(0)} ms (${q.took.length}); waited ${q.waited}`);
return out.join("\n");
