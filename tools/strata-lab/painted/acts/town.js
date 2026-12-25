// 42.803 42 Through the town in the canyon's own wall: along its street with them, out over the drop to see it under its rock, and back in.
staged(() => 1.5);
// (no wild herd runs through the streets)
const tame = () => { for (const h of P.herds.all) if (h.herd.run && !h.of && h.until === undefined) h.until = P.time() - 2; };
tame();
const cam = camera([[0, { on: -10, right: 1.8, up: 3.9 }, { on: 10, right: -2, up: 1.9 }], [10, { on: -12, right: 3, up: 5 }, { on: 11, right: -5, up: 2.4 }], [21, { on: -5, right: 17, up: 5 }, { on: 6, right: -8, up: 4 }], [31, { on: 5, right: 19, up: 4.4 }, { on: 6, right: -10, up: 5.4 }], [42, { on: -11, right: 2.2, up: 4.2 }, { on: 11, right: -4, up: 2.4 }]], { soft: 1.8 });
return (t, dt) => { tame(); return cam(t, dt); };
