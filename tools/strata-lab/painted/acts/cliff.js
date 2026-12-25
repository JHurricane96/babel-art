// 12.885 26 A ledge in a great wall over the clouds: from behind them the camera goes out over the drop and up, until the wall, the clouds under it and the islands are all there and the three are small on their ledge; and comes back.
staged(() => 1.35);
// (nobody else is on the way: three strangers came toward them, and through one of them)
const alone = () => { for (const h of P.herds.all) if (h.until === undefined && !["walker-red", "walker-ochre", "walker-blue"].includes(h.kind)) h.until = P.time() - 2; };
alone();
const cam = camera([[0, { on: -8.5, right: -1.8, up: 3.4 }, { on: 9, right: -0.5, up: 1.6 }], [2, { on: -8.5, right: -1.8, up: 3.4 }, { on: 9, right: -0.5, up: 1.6 }], [11, { on: -19, right: -15, up: 7.5 }, { on: 20, right: -4, up: 0.8 }], [18, { on: -21, right: -25, up: 9 }, { on: 20, right: -8.5, up: 0.8 }], [26, { on: -9, right: -2.4, up: 3.6 }, { on: 10, right: -0.5, up: 1.6 }]], { soft: 1.6 });
return (t, dt) => { alone(); return cam(t, dt); };
