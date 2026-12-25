// 42.56 26 A path in the canyon's wall: from behind them the camera goes out over the drop, sees them small on their path with the depth under them, and comes back.
staged(() => 1.35);
// (the horses of the place are in the film `herd`)
for (const h of P.herds.all) if (h.herd.run && !h.of) h.until ??= P.time() - 1;
const cam = camera([[0, { on: -8.5, right: 1.8, up: 3.4 }, { on: 9, right: 1, up: 1.4 }], [2, { on: -8.5, right: 1.8, up: 3.4 }, { on: 9, right: 1, up: 1.4 }], [11, { on: -16, right: 25, up: 6 }, { on: 11, right: 3, up: -3 }], [18, { on: -9, right: 33, up: 2 }, { on: 9, right: 2, up: -4 }], [26, { on: -9, right: 2.4, up: 3.6 }, { on: 10, right: 1, up: 1.4 }]], { soft: 1.6 });
return (t, dt) => { if (t < 1) for (const h of P.herds.all) if (h.herd.run && !h.of && h.until === undefined) h.until = P.time() - 1; return cam(t, dt); };
