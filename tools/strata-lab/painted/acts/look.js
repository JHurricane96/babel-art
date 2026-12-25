// Places of the day as one walks up to them (walk.mjs ask --js=acts/look.js --out=PREFIX): a picture of each, the hour, who is about, and how high the land lies to both sides.
const L = [3000, 7600, 8450, 8620, 8800, 13700, 14700, 15470, 15560, 20500, 22500, 24800, 35700, 36000, 39700, 40300, 40900, 41240, 42300], out = [], rest = () => new Promise((r) => setTimeout(r, 4));
for (const m of L) {
  await P.stand(m); P.walk(true, 1); for (let k = 0; k < 240; k++) { P.step(1 / 30); if (k % 20 === 0) await rest(); while (P.busy()) { P.step(0); await rest(); } } for (let k = 0; k < 12; k++) P.draw(1 / 30); await shot(String(m)); P.walk(false);
  const w = P.where(), a = P.partyAt(), y = P.origin(), q = P.walker(), h = (d, f) => { const g = P.view ? 0 : 0; return Math.round(P.height?.(w.x + Math.cos(q.yaw) * d + Math.sin(q.yaw) * f, w.z - Math.sin(q.yaw) * d + Math.cos(q.yaw) * f) ?? NaN); };
  out.push(`${m}: ${P.moment().hour.toFixed(1)} h, along ${w.along.toFixed(0)}, at ${w.x.toFixed(0)} ${w.z.toFixed(0)}, yaw ${q.yaw.toFixed(2)}; right of the way ${[10, 30, 60, 120, 250].map((d) => h(d, 0)).join(" ")}; left ${[10, 30, 60, 120, 250].map((d) => h(-d, 0)).join(" ")}; ahead ${[20, 60, 150, 400].map((f) => h(0, f)).join(" ")}; ` + P.herds.all.filter((o) => o.herd.run).map((o) => `${o.kind} x${o.herd.animals.length} ${Math.round(Math.hypot(o.herd.home.x - w.x, o.herd.home.z - w.z))} m`).slice(0, 8).join(", "));
}
return out.join("\n");
