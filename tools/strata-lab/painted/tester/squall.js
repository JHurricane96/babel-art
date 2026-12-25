// Does the storm go in steps? (node warm.mjs do tester/squall.js) Only its own picture of the sky is drawn, 30 to the second, as the page draws it (strips, and cells from the worker), and held against the frame before. Where a new picture takes over (every 8th frame) or new cells do (every 2 s),
// nothing may stand out. Flashes are left out. Says: how much changes a frame, the frames that stand out, and by which place in the 8 they do.
const q = P.squall, R = P.renderer, V = P.parts.cam.position, FROM = [4, 30, 44, 84, 98, 140], N = 75, out = [];
P.set({ weather: "storm" });
for (const from of FROM) {
  q.begin(P.eye.yaw, P.parts.light.dir, from); q.whole(V, V.y - 4, P.eye.yaw);
  const o = q["out"], W = o.width, H = o.height, f = new Float32Array(W * H * 4), half = new Uint16Array(W * H * 4), d = []; let was;
  const read = () => { R.readRenderTargetPixels(o, 0, 0, W, H, half); const g = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const v = half[i * 4 + 1], e = (v >> 10) & 31, m = v & 1023; g[i] = e ? 2 ** (e - 15) * (1 + m / 1024) : (2 ** -14 * m) / 1024; } return g; };
  for (let k = 0; k < N; k++) {
    for (let w = 0; w < 200 && !(q["come"] || q["coming"]?.data) && q.t > q["at"][1] - 0.5; w++) await new Promise((r) => setTimeout(r, 10));
    q.step(1 / 30, V, V.y - 4, P.eye.yaw); const g = read(); if (was) { let s = 0; for (let i = 0; i < g.length; i++) s += Math.abs(g[i] - was[i]); d.push([(1000 * s) / g.length, q["done"], q.struck]); } was = g;
  }
  const calm = d.filter((v, i) => v[2] < 0.01 && !(d[i - 1]?.[2] > 0.01)), mid = [...calm].sort((a, b) => a[0] - b[0])[calm.length >> 1][0], by = Array.from({ length: q["of"] }, (_, p) => { const l = calm.filter((v) => v[1] === p); return l.length ? (l.reduce((s, v) => s + v[0], 0) / l.length / mid).toFixed(2) : "-"; });
  out.push(`from ${from} s: a frame changes ${mid.toFixed(2)} thousandths; most ${(Math.max(...calm.map((v) => v[0])) / mid).toFixed(2)} times that; by place in the ${q["of"]}: ${by.join(" ")}; waited ${q.waited}, a filling ${(q.took.reduce((a, b) => a + b, 0) / Math.max(1, q.took.length)).toFixed(0)} ms`);
}
return out.join("\n");
