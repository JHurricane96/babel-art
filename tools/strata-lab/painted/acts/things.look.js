// The day's great things of the older countries (wonders.ts), each from the road as one comes and from close by. `npx tsx painted/sums/things.ts DAY.bin OUT.js` writes the whole question, with where they stand; then walk.mjs ask --js=OUT.js --seed=DAY --patient --out=PREFIX.
const out = [], rest = () => new Promise((r) => setTimeout(r, 4));
for (const [name, km, views] of THINGS) {
  await P.stand(km); while (P.busy()) P.step(0), await rest();
  for (const [i, [a, b]] of views.entries()) {
    const y = P.land ? P.land(a[0], a[1]) : undefined, A = { x: a[0], z: a[1], y: a[2] }, be = () => P.be({ ...A, yaw: Math.atan2(b[0] - A.x, b[1] - A.z), pitch: Math.atan2(b[2] - A.y, Math.hypot(b[0] - A.x, b[1] - A.z)), further: 2.4, going: 0 });
    P.step(1 / 30), be(); for (let k = 0; k < 8; k++) { P.step(1 / 30); be(); await rest(); while (P.busy()) P.step(0), be(), await rest(); } for (let k = 0; k < 2; k++) P.draw(1 / 30), be(), await rest(); P.draw(1 / 30);
    const c = document.getElementById("view"), s = document.createElement("canvas"); (s.width = c.width), (s.height = c.height), s.getContext("2d").drawImage(c, 0, 0); window.pictures[`${name}-${i}`] = s.toDataURL("image/jpeg", 0.92).split(",")[1];
  }
  out.push(`${name}: ${(km / 1000).toFixed(2)} km, hour ${P.moment().hour.toFixed(1)}`);
}
return out.join("\n");
