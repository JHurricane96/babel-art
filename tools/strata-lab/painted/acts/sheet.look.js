// A day at a glance: what one sees who stands at each of some places of it, on one sheet of small pictures (each with its kilometre and country). For whoever puts things together: is anything broken, does one thing look like another, where is there nothing?
//   walk.mjs ask --js=FILE --seed=DAY --patient --w=1280 --h=720 --out=PREFIX     FILE: `const O = { km: [1, 3, ...], wide: 5, w: 640, walk: 2 };` and this (walk: seconds one goes on before the picture is taken; pace: at which)
const o = { km: Array.from({ length: 20 }, (_, i) => 1 + 2 * i), wide: 4, w: 640, walk: 2, pace: 1, per: 20, ...(typeof O === "undefined" ? {} : O) }, rest = (n = 4) => new Promise((r) => setTimeout(r, n)), c = document.getElementById("view"), h = Math.round((o.w * c.height) / c.width), out = [];
for (let part = 0; part * o.per < o.km.length; part++) {
  const l = o.km.slice(part * o.per, (part + 1) * o.per), s = document.createElement("canvas"); s.width = o.wide * o.w; s.height = Math.ceil(l.length / o.wide) * h; const g = s.getContext("2d");
  for (const [i, km] of l.entries()) {
    const t0 = performance.now(), came = await Promise.race([P.stand(km * 1000).then(() => true), rest(60000).then(() => false)]); if (!came) { out.push(`BAD ${km} km did not open within a minute`); continue; }
    for (let k = 0; P.busy() && k < 5000; k++) P.step(0), await rest(); P.walk(true, o.pace); for (let k = 0; k < o.walk * 30; k++) { P.step(1 / 30); /* (the clock too, or nobody moves, no scene plays, and the three stay where they were: 29 December 2026) */ P.set({ time: P.time() + 1 / 30 }); if (k % 6 === 0) await rest(1); } for (let k = 0; P.busy() && k < 2000; k++) P.step(0), await rest(); P.draw(1 / 30); P.step(1 / 30); P.draw(1 / 30);
    const x = (i % o.wide) * o.w, y = Math.floor(i / o.wide) * h, name = document.getElementById("place")?.textContent ?? ""; g.drawImage(c, x, y, o.w, h); g.font = `600 ${Math.round(o.w / 32)}px sans-serif`; g.fillStyle = "#0009"; g.fillRect(x, y, g.measureText(name).width + 14, o.w / 21); g.fillStyle = "#fff"; g.fillText(name, x + 7, y + o.w / 29); out.push(`${name}: ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  }
  window.pictures[`sheet${part}`] = s.toDataURL("image/jpeg", 0.86).split(",")[1];
}
P.walk(false); return out.join("\n");
