// What does the storm cost? (walk.mjs ask --js=tester/squall-time.js, on a real card) Standing at one place, by turns: without it, its clouds coming, in the rain, and again. (On the walk the land changed as much as the storm costs: 14.9 ms without it at first, 17.9 a minute later, 2026-12-25.) Each frame is ended (one point read back) and timed.
const q = P.squall, gl = P.renderer.getContext(), px = new Uint8Array(4), V = P.parts.cam.position, all = {}, cells = [], end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
await P.stand(14000); P.walk(false, 1); q.sized(1600);
const run = async (name, from) => {
  P.set({ weather: from === undefined ? "noon" : "storm" });
  if (from !== undefined) q.begin(P.eye.yaw, P.parts.light.dir, from), q.whole(V, V.y - 4, P.eye.yaw);
  for (let k = 0; k < 130; k++) { await new Promise((r) => setTimeout(r, 1)); end(); const c = q["coming"], b = c?.put ?? 0, t = performance.now(); P.step(1 / 60); P.draw(1 / 60); end(); const ms = performance.now() - t; if (k < 30) continue; (all[name] ??= []).push(ms); if (q["coming"] === c && (c?.put ?? 0) > b) cells.push(ms); }
};
for (let r = 0; r < 4; r++) { await run("without"); await run("clouds coming", 6); await run("in the rain", 72); }
const s = (l) => { const a = [...l].sort((x, y) => x - y), p = (k) => (a[Math.min(a.length - 1, Math.floor(k * a.length))] ?? 0).toFixed(1); return `middle ${p(0.5)} ms, 95 of 100 under ${p(0.95)}, longest ${p(1)}`; }, turns = (l) => [0, 1, 2, 3].map((r) => [...l.slice(r * 100, r * 100 + 100)].sort((a, b) => a - b)[50].toFixed(1)).join(" ");
return [...Object.entries(all).map(([n, l]) => `${n}: ${s(l)} (its four turns: ${turns(l)})`), `frames that take in cells (${cells.length}): ${s(cells)}`, `waited ${q.waited}`].join("\n");
