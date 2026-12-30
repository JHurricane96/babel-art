// 42.36 21 Horses run past them on the path above the canyon: they stop, the first points, they turn after them, and so does the camera, out over the edge; then on.
const stop = 4.6, go = 13; staged((t) => (t < stop || t > go ? 1.35 : 0));
let l; const off = new Map(), all = () => l.flatMap((h) => h.herd.animals.map((q) => q.at(P.time())));
const cam = camera([[0, { on: -9, right: 3, up: 3.2 }, { on: 8, right: 0, up: 1.4 }], [3, { on: -9, right: 3.4, up: 3 }, { on: 8, right: 0, up: 1.4 }], [9, { on: -8.5, right: 9, up: 2.7 }, { on: 9, right: -1, up: 1.3 }], [13, { on: -8.5, right: 9.6, up: 3 }, { on: 12, right: 0, up: 1 }], [21, { on: -9, right: 3, up: 3.6 }, { on: 10, right: 0, up: 1.2 }]]);
return (t, dt) => {
  const s = P.mid(), e = P.way(s), now = P.walker().now;
  if (!l && t > -3) l = P.herds.all.filter((h) => /horse/.test(h.kind) && h.herd.run && !h.of && h.until === undefined).map((h) => ({ h, d: Math.hypot(h.herd.home.x - e.x, h.herd.home.z - e.z) })).filter((q) => q.d < 160).sort((a, b) => a.d - b.d).slice(0, 7).map((q) => q.h);
  // (nobody runs before; then one group after the other, along the path and past them, and on when they are there)
  for (const h of l ?? []) h.next = now + 90;
  (l ?? []).forEach((h, i) => { /* (the nearest are off before we look: the three walked right in among them) */ if (t < -2.6 + 0.9 * i || t > 13 || (off.get(h) ?? -9) > t - 5.5) return; const a = h.herd.home, ds = [150, 120, 95]; for (const far of ds) { const g = P.way(s + far + 10 * i), [hx, hz] = heads(s + far), y = { x: g.x - hz * (1 + 2.2 * (i % 3)), z: g.z + hx * (1 + 2.2 * (i % 3)) }, n = Math.hypot(y.x - a.x, y.z - a.z); if (n < 25) break; const m = Math.min(n, 100); if (h.herd.run(((y.x - a.x) * m) / n, ((y.z - a.z) * m) / n, now)) { off.set(h, t); return; } } off.set(h, t - 4.8); });
  const c = cam(t, dt); if (!l?.length) return c;
  // (what they look after is the horses that are nearest before them)
  const [dx, dz] = heads(s, 20), near = all().map((q) => ({ q, f: (q.x - e.x) * dx + (q.z - e.z) * dz, d: Math.hypot(q.x - e.x, q.z - e.z) })).filter((q) => q.d < 90).sort((a, b) => a.d - b.d).slice(0, 8), m = near.length ? { x: near.reduce((k, q) => k + q.q.x, 0) / near.length, z: near.reduce((k, q) => k + q.q.z, 0) / near.length } : { x: e.x + dx * 40, z: e.z + dz * 40 };
  const seen = { x: evenly("mx", m.x, dt || 1 / 30, 1.3), z: evenly("mz", m.z, dt || 1 / 30, 1.3) };
  P.party.look = t > stop && t < go - 0.2 ? { ...seen, from: P.time() + (stop + 1.4 - t), to: P.time() + (stop + 4 - t) } : undefined;
  return c;
};
