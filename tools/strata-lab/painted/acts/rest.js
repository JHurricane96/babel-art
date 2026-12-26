// 13.668 24 A great view, and what a pause looks like: they stop before the mountain in pieces for a few seconds, stand, look, one points, and on they go.
const stop = 4, go = 12, q = P.way(s00 + 34), [dx, dz] = heads(s00 + 34, 16), view = { x: q.x + dx * 260 + dz * 130, z: q.z + dz * 260 - dx * 130 };
staged((t) => (t < stop || t > go ? 1.3 : 0));
const cam = camera([[0, { on: -8, right: -2.6, up: 3 }, { on: 8, right: 1, up: 1.2 }], [5, { on: -8.5, right: -3, up: 3.2 }, { on: 9, right: 2.5, up: 1.1 }], [13, { on: -11, right: -4.6, up: 4.6 }, { on: 11, right: 4, up: 1.1 }], [24, { on: -8.5, right: -2.4, up: 3.6 }, { on: 11, right: 0, up: 0.9 }]]);
return (t, dt) => { P.party.look = t > stop + 0.5 && t < go - 0.3 ? { ...view, from: P.time() + (stop + 2.4 - t), to: P.time() + (stop + 4.6 - t) } : undefined; return cam(t, dt); };
