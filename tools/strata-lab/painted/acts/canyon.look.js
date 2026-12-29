// The great canyon of a day from its best places, for a sheet (`npx tsx sums/views.ts DAY.bin OUT.js [views]` writes the whole question; then walk.mjs ask --js=OUT.js --seed=DAY --patient --out=PREFIX, here or on the laptop): one picture for each of VIEWS, or, without any, the great view of the day. A view: [name, metres into the land, metres toward the gorge, metres
// over the land there, the same three of what one looks at (its height over the land there)]. All goes by the day's layout (lands/canyon.ts), which the page tells (`P.canyon`).
const C = P.canyon, L = "Great canyon", out = [], rest = () => new Promise((r) => setTimeout(r, 4)); if (!C || !P.place(L, 0, 0)) return "no canyon on this day";
const X = C.crossing, hand = (s) => (X && s > X.at ? -1 : 1), one = (k) => C.scenes.find((q) => q.name === k), g = one(C.great), rim = (s) => { const T = hand(s) > 0 ? C.T.left : C.T.right; return hand(s) * T[Math.round((s + 1200) / 5)]; };
const GREAT = { crossing: () => ["crossing", X.at - 150, 26, 34, X.at + 14, 0, -8], town: () => ["town", g.at - g.k * 40 - 120, 105, 95, g.at, -14, 4], bend: () => ["bend", g.at - 60, rim(g.at) - 4, 26, g.at + 10, rim(g.at) + g.out * 0.8, 0], spring: () => ["spring", g.at - 105, 60, 70, g.at, -60, 6], cave: () => ["cave", g.at - 210, 40, 46, g.at, g.rim - 50, 10] };
const VIEWS = typeof WANT === "undefined" ? [GREAT[C.great]()] : WANT.map((w) => (typeof w === "string" ? GREAT[w]() : w));
const at = (s, u, h) => { const o = P.place(L, s, u * hand(s)); return { x: o.x, z: o.z, y: o.y + h }; };
for (const [name, ...v] of VIEWS) {
  // (KM: where along the day the canyon's metres lie, as sums/views.ts has worked it out: the page is told to stand there, for the fine land to come)
  const m = KM.reduce((o, q) => (Math.abs(q[0] - v[0]) < Math.abs(o[0] - v[0]) ? q : o))[1]; await P.stand(m); while (P.busy()) P.step(0), await rest(); const a = at(...v.slice(0, 3)), b = at(...v.slice(3)), be = () => P.be({ ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), further: 2.4, going: 0 });
  P.step(1 / 30), be(); for (let k = 0; k < 9; k++) { P.step(1 / 30); be(); await rest(); while (P.busy()) P.step(0), be(), await rest(); } for (let k = 0; k < 2; k++) P.draw(1 / 30), be(), await rest(); P.draw(1 / 30);
  const c = document.getElementById("view"), s = document.createElement("canvas"); (s.width = c.width), (s.height = c.height), s.getContext("2d").drawImage(c, 0, 0); window.pictures[name] = s.toDataURL("image/png").split(",")[1]; out.push(`${name}: ${(m / 1000).toFixed(2)} km, hour ${P.moment().hour.toFixed(1)}`);
}
return out.join("\n");
