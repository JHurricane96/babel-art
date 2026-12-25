// 40.6 26 A herd runs across their way: they stop, the first points, they turn after it, and so does the camera; then on.
const stop = 5.2, go = 18; staged((t) => (t < stop || t > go ? 1.35 : 0));
let l, seen; const at = () => { const a = l.flatMap((h) => h.herd.animals.map((q) => q.at(P.time()))); return { x: a.reduce((s, q) => s + q.x, 0) / a.length, z: a.reduce((s, q) => s + q.z, 0) / a.length }; }, off = new Set();
const cam = camera([[0, { on: -8, right: 2.6, up: 3 }, { on: 9, right: 0, up: 1.4 }], [6, { on: -7.5, right: 3, up: 2.6 }, { on: 9, right: 0, up: 1.6 }], [18, { on: -8.5, right: 1.4, up: 3 }, { on: 9, right: 0, up: 1.6 }], [26, { on: -9, right: 2.6, up: 3.4 }, { on: 10, right: 0, up: 1.6 }]]);
return (t, dt) => {
  const e = P.way(P.mid()), [dx, dz] = heads(P.mid(), 20);
  if (!l && t > -1) l = P.herds.all.filter((h) => /horse/.test(h.kind) && h.herd.run && !h.of && h.until === undefined).map((h) => ({ h, d: Math.hypot(h.herd.home.x - e.x, h.herd.home.z - e.z) })).filter((q) => q.d < 150).sort((a, b) => a.d - b.d).slice(0, 6).map((q) => q.h);
  // (to the other side of the way, close before them, one group after the other)
  (l ?? []).forEach((h, i) => { if (t > 2.6 + 0.7 * i && !off.has(h)) { off.add(h); const c = { x: e.x + dx * (13 + 4.5 * i), z: e.z + dz * (13 + 4.5 * i) }, a = h.herd.home, n = Math.hypot(c.x - a.x, c.z - a.z) || 1, far = n + 85; for (const q of [0, 0.12, -0.12, 0.25, -0.25]) { const y = Math.atan2(c.x - a.x, c.z - a.z) + q; if (h.herd.run(Math.sin(y) * far, Math.cos(y) * far, P.walker().now)) break; } h.next = P.walker().now + 90; } });
  const c = cam(t, dt); if (!l?.length) return c;
  const m = at(); seen = { x: evenly("mx", m.x, dt || 1 / 30, 1.6), z: evenly("mz", m.z, dt || 1 / 30, 1.6) };
  P.party.look = t > stop + 0.4 && t < go - 0.2 ? { ...seen, from: P.time() + (stop + 1.2 - t), to: P.time() + (stop + 3.6 - t) } : undefined;
  // (the view turns with them, no farther than the three stay in the picture)
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), k = 0.75 * step(3.4, 7, t) * (1 - step(14, 20, t)), to = Math.max(-0.62, Math.min(0.62, turn(Math.atan2(seen.x - c.x, seen.z - c.z) - c.yaw))); return { ...c, yaw: c.yaw + evenly("ty", k * to, dt || 1 / 30, 2) };
};
