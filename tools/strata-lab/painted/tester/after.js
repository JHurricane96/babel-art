// A question for walk.mjs ask (put by run.mjs, which sets O): what goes on after one has come somewhere, picture by picture, and what does it cost? One goes from place to place (`at`, km) as whole.js does, and walks `n` pictures at each. Told for every `by` pictures: a whole picture, the page's own part (the step, the drawing), the strips of the hills' shadows and what else is drawn on the side, the triangles, what is still to be done and how many workers are at it.
// Written because whole.js said a version was dearer at a place where census.js, which came there first, found nothing.
const o = { at: [], n: 210, by: 30, pace: 1, ...O }, R = P.renderer, gl = R.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), rest = (t = 1) => new Promise((f) => setTimeout(f, t)), out = [], mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const had = R.renderBufferDirect; let side = {}; R.renderBufferDirect = function (...a) { const t = R.getRenderTarget(), k = t ? `${t.width}x${t.height}` : "screen"; side[k] = (side[k] ?? 0) + 1; return had.apply(R, a); };
for (const km of o.at) {
  P.walk(false, o.pace); await P.stand(km * 1000); let waited = 0; for (; P.busy() && waited < 9000; waited++) P.step(0), await rest(1); P.settle?.(); P.walk(true, o.pace); out.push(`== ${km} km (${waited} steps till all was there)`);
  for (let k = 0; k < o.n; k += o.by) {
    const l = [], side0 = {}; let w; for (let q = 0; q < o.by; q++) { await rest(1); end(); side = {}; const a = performance.now(); P.onward(1 / 30); const b = performance.now(); P.set({ time: P.time() + 1 / 30 }); P.draw(1 / 30); const c = performance.now(); end(); l.push([performance.now() - a, b - a, c - b, R.info.render.triangles]); for (const s in side) side0[s] = (side0[s] ?? 0) + side[s] / o.by; } w = P.waits?.() ?? {};
    out.push(`${k}\t${mid(l.map((q) => q[0])).toFixed(1)} (mean ${mean(l.map((q) => q[0])).toFixed(1)})\tstep ${mid(l.map((q) => q[1])).toFixed(1)}\tdrawing told ${mid(l.map((q) => q[2])).toFixed(1)}\t${Math.round(mid(l.map((q) => q[3])) / 1000)}k\t${["1024x1024", "2048x3072", "1536x1536", "512x210", "1024x64"].map((s) => `${s}: ${(side0[s] ?? 0).toFixed(1)}`).join(" ")}\t${JSON.stringify(w)}`);
  }
}
R.renderBufferDirect = had; P.walk(false, o.pace); return out.join("\n");
