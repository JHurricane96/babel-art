// A land laid along the way from given places, one picture each (sums/views.ts writes the whole question, with LAND, VIEWS and KM before this; then walk.mjs ask --js=IT --seed=DAY --patient --out=PREFIX, here or on the laptop).
// VIEWS: [name, metres into the land, metres to the right of the way, metres over the land there, the same three of what one looks at]. KM: [metres into the land, metre of the day].
const out = [], rest = () => new Promise((r) => setTimeout(r, 4)), at = (s, d, h) => { const o = P.place(LAND, s, d); return { x: o.x, z: o.z, y: o.y + h }; }; if (!P.place(LAND, 0, 0)) return `no ${LAND} on this day`;
for (const [name, ...v] of VIEWS) {
  await P.stand(KM.reduce((o, q) => (Math.abs(q[0] - v[0]) < Math.abs(o[0] - v[0]) ? q : o))[1]); while (P.busy()) P.step(0), await rest();
  const be = () => { const a = at(...v.slice(0, 3)), b = at(...v.slice(3)); P.be({ ...a, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), further: 2.4, going: 0 }); };
  P.step(1 / 30), be(); for (let k = 0; k < 9; k++) { P.step(1 / 30); be(); await rest(); while (P.busy()) P.step(0), be(), await rest(); } for (let k = 0; k < 2; k++) P.draw(1 / 30), be(), await rest(); P.draw(1 / 30);
  const c = document.getElementById("view"), s = document.createElement("canvas"); (s.width = c.width), (s.height = c.height), s.getContext("2d").drawImage(c, 0, 0); window.pictures[name] = s.toDataURL("image/png").split(",")[1]; out.push(`${name}: hour ${P.moment().hour.toFixed(1)}`);
}
return out.join("\n");
